import { renderCertificatePdf, renderCertificatePng } from "@/server/certificate-doc";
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

async function readable(id: string) {
  const file = await certificateFile(id);
  if (!file) return null;
  const token = (await cookies()).get("sk_session")?.value ?? "";
  const user = token ? await userBySession(token) : null;
  if (!file.listed && user?.id !== file.userId) return null;
  return file;
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const file = await readable(id);
    if (!file) return apiFailure("Certificate not found.", "CERTIFICATE_NOT_FOUND", 404);
    const format = new URL(request.url).searchParams.get("format") === "pdf" ? "pdf" : "png";
    const artwork = {
      id: file.id,
      studentName: file.studentName,
      courseTitle: file.courseTitle,
      issuedOn: file.issuedOn,
      skillsLine: file.skillsLine,
      studyHours: file.studyHours,
      moduleCount: file.moduleCount,
      revoked: file.revoked,
      verifyUrl: `${await origin()}/verify/${file.id}`,
    };
    const png = await renderCertificatePng(artwork);
    if (format === "png") {
      return new Response(new Uint8Array(png), {
        headers: { "Content-Type": "image/png", "Content-Disposition": `attachment; filename="${file.id}.png"`, "Cache-Control": "private, no-store" },
      });
    }
    const pdf = await renderCertificatePdf(png);
    return new Response(new Uint8Array(pdf), {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${file.id}.pdf"`, "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return apiError(error, "The certificate could not be generated.");
  }
}
