import { renderQrPng } from "@/server/certificate-doc";
import { certificateFile, userBySession } from "@/server/domain";
import { apiError, apiFailure } from "@/server/api-response";
import { cookies, headers } from "next/headers";

export const dynamic = "force-dynamic";

async function origin() {
  const configured = process.env.APP_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  const headerStore = await headers();
  const fromBrowser = headerStore.get("origin");
  if (fromBrowser) return fromBrowser;
  const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host") ?? "localhost:3000";
  const proto = headerStore.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const file = await certificateFile(id);
    if (!file) return apiFailure("Certificate not found.", "CERTIFICATE_NOT_FOUND", 404);
    const token = (await cookies()).get("sk_session")?.value ?? "";
    const user = token ? await userBySession(token) : null;
    if (!file.listed && user?.id !== file.userId) {
      return apiFailure("Certificate not found.", "CERTIFICATE_NOT_FOUND", 404);
    }
    const png = await renderQrPng(`${await origin()}/verify/${file.id}`);
    return new Response(new Uint8Array(png), {
      headers: { "Content-Type": "image/png", "Cache-Control": "private, max-age=3600" },
    });
  } catch (error) {
    return apiError(error, "The certificate QR code could not be generated.");
  }
}
