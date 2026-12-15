import { getCourse } from "@/data/mock-data";
import { formatDate } from "@/lib/format";
import { Logo } from "@/components/logo";

export function CertificateSheet({
  id,
  student,
  courseSlug,
  issuedOn,
}: {
  id: string;
  student: string;
  courseSlug: string;
  issuedOn: string;
}) {
  const course = getCourse(courseSlug);
  return (
    <article className="certificate mx-auto max-w-3xl">
      <Logo />
      <p className="mt-6 text-sm font-semibold tracking-wide">Certificate of completion</p>
      <h1 className="mt-3 text-4xl">{student}</h1>
      <p className="mt-4 text-lg">has met the completion rules for</p>
      <p className="mt-2 font-display text-2xl font-bold">{course?.title}</p>
      <p className="mt-4">Issued {formatDate(issuedOn)} by SkillKonnect, a Leenkonnect company.</p>
      <p className="mt-2">Certificate ID {id}</p>
      <p className="mt-6 text-sm">This record can be checked on the public verification page. A certificate is issued only after the pass mark and the required work.</p>
    </article>
  );
}
