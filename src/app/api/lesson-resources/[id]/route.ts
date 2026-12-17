import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { lessonResourceDownload, userBySession } from "@/server/domain";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const token = (await cookies()).get("sk_session")?.value ?? "";
    const user = token ? await userBySession(token) : null;
    const resource = await lessonResourceDownload(user?.id ?? null, id);
    const safeName = resource.file_name.replace(/[\r\n"]/g, "_");
    return new NextResponse(new Uint8Array(resource.file_data), {
      headers: {
        "Content-Type": resource.mime_type,
        "Content-Disposition": "attachment; filename=\"" + safeName + "\"; filename*=UTF-8''" + encodeURIComponent(resource.file_name),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "This lesson resource is unavailable or you do not have access." }, { status: 404 });
  }
}
