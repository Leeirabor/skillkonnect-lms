import { Logo } from "@/components/logo";
import { formatDate } from "@/lib/format";
import Image from "next/image";

export function CertificateSheet({
  id,
  student,
  courseTitle,
  issuedOn,
  skillsLine = "",
  studyHours = 0,
  moduleCount = 0,
  status = "valid",
}: {
  id: string;
  student: string;
  courseTitle: string;
  issuedOn: string;
  skillsLine?: string;
  studyHours?: number;
  moduleCount?: number;
  status?: "valid" | "revoked";
}) {
  const hours = studyHours ? `${studyHours} ${studyHours === 1 ? "hour" : "hours"}` : "";
  const modules = moduleCount ? `${moduleCount} ${moduleCount === 1 ? "module" : "modules"}` : "";
  const length = [hours, modules].filter(Boolean).join(" · ");
  return (
    <article className="certificate relative mx-auto w-full max-w-5xl overflow-hidden" aria-label="Certificate of completion">
      <div className="pointer-events-none absolute inset-6 rounded-[2px] border border-[#20BFA9]/70" />
      <div className="pointer-events-none absolute inset-8 rounded-[2px] border border-[#142C46]/30" />
      <div className="relative grid gap-8 px-6 py-8 sm:px-12 sm:py-10">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <Logo />
          <p className="text-sm font-semibold text-[#64748B]">A Leenkonnect company</p>
        </header>
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-[0.22em] text-[#64748B] uppercase">Certificate of completion</p>
          {status === "revoked" ? <p className="mt-3 text-sm font-semibold tracking-wide text-[#142C46] uppercase">Revoked</p> : null}
          <p className="mt-6 text-[#64748B]">This is to certify that</p>
          <h1 className="mt-2 text-4xl sm:text-5xl">{student}</h1>
          <p className="mt-4 text-[#64748B]">has completed</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#142C46]">{courseTitle}</p>
          {skillsLine ? <p className="mt-4 max-w-xl text-[#64748B]">{skillsLine}</p> : null}
          <p className="mt-4 text-sm text-[#64748B]">
            {issuedOn ? `Completed ${formatDate(issuedOn)}` : ""}
            {length ? ` · ${length}` : ""}
          </p>
        </div>
        <footer className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="mb-2 h-px w-56 bg-[#142C46]" />
            <p className="font-display text-lg font-bold">Elisha Irabor</p>
            <p className="text-sm text-[#64748B]">Lead Consultant and Strategist</p>
          </div>
          <div className="flex items-center gap-3">
            <Image src={`/api/certificates/${id}/qr`} alt="" width={84} height={84} unoptimized className="h-20 w-20 bg-white" />
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#64748B] uppercase">Certificate ID</p>
              <p className="font-semibold">{id}</p>
            </div>
          </div>
        </footer>
      </div>
    </article>
  );
}
