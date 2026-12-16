import { createHash } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";

export type VideoQuality = "480" | "720";

export type StoredVideo = { provider: "cloudinary" | "cloudinary-upload" | "bunny"; publicId: string };

export function videoConfigured(): boolean {
  return activeProvider() !== "none";
}

export function activeProvider(): "cloudinary" | "bunny" | "none" {
  const choice = (process.env.VIDEO_PROVIDER ?? "cloudinary").trim().toLowerCase();
  if (choice === "bunny") {
    return process.env.BUNNY_STREAM_API_KEY?.trim() && process.env.BUNNY_LIBRARY_ID?.trim() ? "bunny" : "none";
  }
  return cloudinaryReady() ? "cloudinary" : "none";
}

function cloudinaryReady(): boolean {
  return Boolean(process.env.CLOUDINARY_CLOUD_NAME?.trim() && process.env.CLOUDINARY_API_KEY?.trim() && process.env.CLOUDINARY_API_SECRET?.trim());
}

function cloudinaryClient() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return cloudinary;
}

export async function uploadVideo(file: Buffer, filename: string): Promise<StoredVideo> {
  const provider = activeProvider();
  if (provider === "none") throw new Error("Video storage is not configured yet. Add the video keys, or keep this lesson as text.");
  if (file.byteLength > 80 * 1024 * 1024) throw new Error("That video is over 80 MB. The free video plan is more reliable with a shorter file.");
  if (provider === "bunny") return uploadBunny(file, filename);
  const client = cloudinaryClient();
  let delivery: StoredVideo["provider"] = "cloudinary";
  const uploaded = await new Promise<{ public_id: string }>((resolve, reject) => {
    const stream = client.uploader.upload_stream(
      { resource_type: "video", type: "authenticated", folder: "skillkonnect", filename_override: filename },
      (error, result) => {
        if (error || !result) reject(error ?? new Error("Upload failed"));
        else resolve(result);
      },
    );
    stream.end(file);
  }).catch(async (error: { http_code?: number }) => {
    if (error?.http_code !== 400 && error?.http_code !== 401) throw error;
    delivery = "cloudinary-upload";
    return new Promise<{ public_id: string }>((resolve, reject) => {
      const stream = client.uploader.upload_stream(
        { resource_type: "video", type: "upload", folder: "skillkonnect" },
        (err, result) => {
          if (err || !result) reject(err ?? new Error("Upload failed"));
          else resolve(result);
        },
      );
      stream.end(file);
    });
  });
  return { provider: delivery, publicId: uploaded.public_id };
}

export async function uploadImage(file: Buffer): Promise<string> {
  if (!cloudinaryReady()) throw new Error("Image storage is not configured yet.");
  if (file.byteLength > 5 * 1024 * 1024) throw new Error("Use an image under 5 MB.");
  const client = cloudinaryClient();
  const uploaded = await new Promise<{ public_id: string }>((resolve, reject) => {
    const stream = client.uploader.upload_stream({ resource_type: "image", folder: "skillkonnect" }, (error, result) => {
      if (error || !result) reject(error ?? new Error("Upload failed"));
      else resolve(result);
    });
    stream.end(file);
  });
  return uploaded.public_id;
}

export function imageUrl(publicId: string): string | null {
  if (!publicId || !cloudinaryReady()) return null;
  return cloudinaryClient().url(publicId, { secure: true, sign_url: true, transformation: [{ width: 800, crop: "limit", quality: "auto", fetch_format: "auto" }] });
}

export function playbackUrl(stored: StoredVideo | null, quality: VideoQuality): string | null {
  if (!stored) return null;
  if (stored.provider === "bunny") return bunnyPlayback(stored.publicId);
  if (!cloudinaryReady()) return null;
  const height = quality === "720" ? 720 : 480;
  return cloudinaryClient().url(stored.publicId, {
    resource_type: "video",
    type: stored.provider === "cloudinary-upload" ? "upload" : "authenticated",
    sign_url: true,
    secure: true,
    expires_at: Math.floor(Date.now() / 1000) + 60 * 60,
    transformation: [{ height, crop: "limit", quality: "auto:eco" }],
  });
}

async function uploadBunny(file: Buffer, filename: string): Promise<StoredVideo> {
  const library = process.env.BUNNY_LIBRARY_ID!.trim();
  const key = process.env.BUNNY_STREAM_API_KEY!.trim();
  const created = await fetch(`https://video.bunnycdn.com/library/${library}/videos`, {
    method: "POST",
    headers: { AccessKey: key, "Content-Type": "application/json" },
    body: JSON.stringify({ title: filename }),
  });
  if (!created.ok) throw new Error("Bunny Stream did not accept the video.");
  const payload = (await created.json()) as { guid?: string };
  if (!payload.guid) throw new Error("Bunny Stream did not return a video id.");
  const put = await fetch(`https://video.bunnycdn.com/library/${library}/videos/${payload.guid}`, {
    method: "PUT",
    headers: { AccessKey: key, "Content-Type": "application/octet-stream" },
    body: new Uint8Array(file),
  });
  if (!put.ok) throw new Error("Bunny Stream did not store the video file.");
  return { provider: "bunny", publicId: payload.guid };
}

function bunnyPlayback(videoId: string): string | null {
  const library = process.env.BUNNY_LIBRARY_ID?.trim();
  const tokenKey = process.env.BUNNY_TOKEN_KEY?.trim();
  if (!library) return null;
  const expires = Math.floor(Date.now() / 1000) + 60 * 60;
  if (!tokenKey) return `https://iframe.mediadelivery.net/embed/${library}/${videoId}`;
  const token = createHash("sha256").update(`${tokenKey}${videoId}${expires}`).digest("hex");
  return `https://iframe.mediadelivery.net/embed/${library}/${videoId}?token=${token}&expires=${expires}`;
}
