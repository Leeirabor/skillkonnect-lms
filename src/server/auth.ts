import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { asActor, sql } from "@/lib/db";

const service = { id: "", role: "service" };

export function nid(): string {
  return randomBytes(9).toString("base64url");
}

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function validEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 200;
}

export function validPassword(password: string): boolean {
  return password.length >= 8 && password.length <= 200 && /[A-Za-z]/.test(password) && /\d/.test(password);
}

export function slugify(name: string): string {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  return `${base || "learner"}-${nid().slice(0, 6).toLowerCase()}`;
}

export function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 32, (error, key) => {
      if (error) reject(error);
      else resolve(`scrypt$${salt}$${key.toString("hex")}`);
    });
  });
}

export function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, salt, hex] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hex) return Promise.resolve(false);
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 32, (error, key) => {
      if (error) reject(error);
      else {
        const left = Buffer.from(hex, "hex");
        resolve(left.length === key.length && timingSafeEqual(left, key));
      }
    });
  });
}

export async function rateLimit(bucket: string, limit = 10, windowMs = 15 * 60 * 1000): Promise<boolean> {
  const rows = await asActor(service, () => sql<{ hits: number; window_start: string }>("select hits, window_start from rate_limits where bucket = $1", [bucket]));
  const now = Date.now();
  const row = rows[0];
  if (!row || now - new Date(row.window_start).getTime() > windowMs) {
    await asActor(service, () => sql("insert into rate_limits (bucket, hits, window_start) values ($1, 1, now()) on conflict (bucket) do update set hits = 1, window_start = now()", [bucket]));
    return true;
  }
  if (Number(row.hits) >= limit) return false;
  await asActor(service, () => sql("update rate_limits set hits = hits + 1 where bucket = $1", [bucket]));
  return true;
}

export async function audit(actorName: string, action: string, target: string): Promise<void> {
  await asActor(service, () => sql("insert into audit_log (id, actor_name, action, target) values ($1, $2, $3, $4)", [nid(), actorName, action, target]));
}
