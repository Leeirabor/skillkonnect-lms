import { Resvg } from "@resvg/resvg-js";
import { PDFDocument } from "pdf-lib";
import QRCode from "qrcode";
import path from "node:path";

export type CertificateArtwork = {
  id: string;
  studentName: string;
  courseTitle: string;
  issuedOn: string;
  skillsLine: string;
  studyHours: number;
  moduleCount: number;
  revoked: boolean;
  verifyUrl: string;
};

const fonts = ["Manrope-Regular.ttf", "Manrope-Bold.ttf", "Inter-Regular.ttf", "Inter-Bold.ttf"].map((file) =>
  path.join(process.cwd(), "assets", "fonts", file),
);

function xml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function wrap(text: string, width: number) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > width && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 4);
}

function dateLabel(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}

async function qrInner(url: string) {
  const svg = await QRCode.toString(url, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#142C46", light: "#FFFFFF" } });
  const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1] ?? "0 0 29 29";
  const inner = svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  return { viewBox, inner };
}

export async function certificateSvg(input: CertificateArtwork) {
  const qr = await qrInner(input.verifyUrl);
  const nameSize = input.studentName.length > 28 ? 36 : 48;
  const courseLines = wrap(input.courseTitle, 42);
  const skillLines = wrap(input.skillsLine, 70);
  const hours = input.studyHours ? `${input.studyHours} ${input.studyHours === 1 ? "hour" : "hours"}` : "";
  const modules = input.moduleCount ? `${input.moduleCount} ${input.moduleCount === 1 ? "module" : "modules"}` : "";
  const length = [hours, modules].filter(Boolean).join(" · ");
  const rings = Array.from({ length: 16 }, (_, index) => {
    const rx = 160 + index * 24;
    const ry = 60 + index * 12;
    return `<ellipse cx="561" cy="397" rx="${rx}" ry="${ry}" transform="rotate(${index * 8} 561 397)"/>`;
  }).join("");
  const course = courseLines
    .map((line, index) => `<text x="88" y="${390 + index * 36}" font-family="Manrope" font-size="28" font-weight="700" fill="#142C46">${xml(line)}</text>`)
    .join("");
  const skills = skillLines
    .map((line, index) => `<text x="88" y="${520 + index * 22}" font-family="Inter" font-size="16" fill="#64748B">${xml(line)}</text>`)
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1123" height="794" viewBox="0 0 1123 794">
  <rect width="1123" height="794" fill="#FFFFFF"/>
  <g fill="none" stroke="#20BFA9" stroke-opacity="0.22" stroke-width="0.6">${rings}</g>
  <rect x="28" y="28" width="1067" height="738" fill="none" stroke="#142C46" stroke-width="6"/>
  <rect x="42" y="42" width="1039" height="710" fill="none" stroke="#20BFA9" stroke-width="1.5"/>
  <g transform="translate(88 72) scale(1.7)">
    <path d="M15.5 8.2H8.2C5.4 8.2 3.8 10.1 3.8 12.6c0 2.6 1.8 3.9 5.6 4.8 3.5.8 5.2 1.8 5.2 4.2 0 2.6-2.2 4.6-6 4.6-2 0-3.7-.6-4.8-1.5" fill="none" stroke="#20BFA9" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M20 7.2v21.2M20.2 17.4 30.2 8.2M20.2 17.4 30.2 27.6" fill="none" stroke="#142C46" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <text x="158" y="98" font-family="Manrope" font-size="28" font-weight="700" fill="#142C46">Skill</text>
  <text x="228" y="98" font-family="Manrope" font-size="28" font-weight="700" fill="#20BFA9">Konnect</text>
  <text x="1035" y="96" text-anchor="end" font-family="Inter" font-size="14" fill="#64748B">A Leenkonnect company</text>
  <text x="88" y="180" font-family="Inter" font-size="13" letter-spacing="3.2" fill="#64748B">CERTIFICATE OF COMPLETION</text>
  ${input.revoked ? `<text x="1035" y="180" text-anchor="end" font-family="Manrope" font-size="18" font-weight="700" letter-spacing="2" fill="#142C46">REVOKED</text>` : ""}
  <text x="88" y="230" font-family="Inter" font-size="16" fill="#64748B">This is to certify that</text>
  <text x="88" y="290" font-family="Manrope" font-size="${nameSize}" font-weight="700" fill="#142C46">${xml(input.studentName)}</text>
  <text x="88" y="350" font-family="Inter" font-size="16" fill="#64748B">has completed</text>
  ${course}
  ${skills}
  <text x="88" y="${520 + skillLines.length * 22 + 28}" font-family="Inter" font-size="15" fill="#64748B">${xml([dateLabel(input.issuedOn) ? `Completed ${dateLabel(input.issuedOn)}` : "", length].filter(Boolean).join(" · "))}</text>
  <line x1="88" y1="680" x2="360" y2="680" stroke="#142C46" stroke-width="1"/>
  <text x="88" y="706" font-family="Manrope" font-size="18" font-weight="700" fill="#142C46">Elisha Irabor</text>
  <text x="88" y="728" font-family="Inter" font-size="13" fill="#64748B">Lead Consultant and Strategist</text>
  <svg x="900" y="620" width="120" height="120" viewBox="${qr.viewBox}">${qr.inner}</svg>
  <text x="1035" y="758" text-anchor="end" font-family="Inter" font-size="13" fill="#64748B">${xml(input.id)}</text>
</svg>`;
}

export async function renderCertificatePng(input: CertificateArtwork) {
  const svg = await certificateSvg(input);
  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: 3508 },
    font: { fontFiles: fonts, loadSystemFonts: false, defaultFontFamily: "Inter" },
  });
  return Buffer.from(resvg.render().asPng());
}

export async function renderCertificatePdf(png: Buffer) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([841.89, 595.28]);
  const image = await pdf.embedPng(png);
  page.drawImage(image, { x: 0, y: 0, width: 841.89, height: 595.28 });
  return Buffer.from(await pdf.save());
}

export async function renderQrPng(url: string) {
  return QRCode.toBuffer(url, { margin: 1, width: 280, errorCorrectionLevel: "M", color: { dark: "#142C46", light: "#FFFFFF" } });
}
