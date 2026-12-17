import { attemptFile, userBySession } from "@/server/domain";
import { cookies } from "next/headers";
import { apiFailure } from "@/server/api-response";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const token = (await cookies()).get("sk_session")?.value ?? "";
  const user = token ? await userBySession(token) : null;
  if (!user) return apiFailure("Sign in to download this file.", "UNAUTHENTICATED", 401);
  try {
    const file = await attemptFile(user.id, id);
    if (!file) return apiFailure("File not found.", "FILE_NOT_FOUND", 404);
    const name = file.name.replace(/["\r\n]/g, "");
    return new Response(new Uint8Array(file.data), {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${name}"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return apiFailure("You cannot open that file.", "FORBIDDEN", 403);
  }
}
