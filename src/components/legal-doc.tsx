import { TERMS_VERSION } from "@/lib/copy";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { ReactNode } from "react";

function inline(text: string, key: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let index = 0;
  while ((match = pattern.exec(text))) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    if (match[1]) nodes.push(<strong key={`${key}-${index}`}>{match[1]}</strong>);
    else if (match[2]) nodes.push(<em key={`${key}-${index}`}>{match[2]}</em>);
    else if (match[3] && match[4]) {
      nodes.push(
        <a key={`${key}-${index}`} href={match[4]}>
          {match[3]}
        </a>,
      );
    }
    last = match.index + match[0].length;
    index += 1;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function cells(line: string) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function isSeparator(line: string) {
  const parts = cells(line);
  return parts.length > 0 && parts.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function table(lines: string[], key: number) {
  const header = lines.length > 1 && isSeparator(lines[1] ?? "") ? cells(lines[0] ?? "") : null;
  const start = header ? 2 : 0;
  const rows = lines.slice(start).filter((line) => !isSeparator(line));
  return (
    <div key={key} className="legal-table-wrap">
      <table className="legal-table">
        {header ? (
          <thead>
            <tr>
              {header.map((cell, index) => (
                <th key={index} scope="col">
                  {inline(cell, `th${key}-${index}`)}
                </th>
              ))}
            </tr>
          </thead>
        ) : null}
        <tbody>
          {rows.map((line, row) => (
            <tr key={row}>
              {cells(line).map((cell, index) => (
                <td key={index}>{inline(cell, `td${key}-${row}-${index}`)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function isStructural(line: string) {
  const trimmed = line.trim();
  return (
    trimmed.startsWith("|") ||
    trimmed.startsWith(">") ||
    /^#{1,3}\s+/.test(trimmed) ||
    /^[-*]\s+/.test(trimmed) ||
    /^\d+\.\s+/.test(trimmed) ||
    /^(-{3,}|\*{3,})$/.test(trimmed)
  );
}

function Markdown({ source }: { source: string }) {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let index = 0;
  let key = 0;
  while (index < lines.length) {
    const line = lines[index] ?? "";
    const trimmed = line.trim();
    if (trimmed === "") {
      index += 1;
      continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      blocks.push(<hr key={key} />);
      key += 1;
      index += 1;
      continue;
    }
    if (trimmed.startsWith(">")) {
      const quote: string[] = [];
      while (index < lines.length && (lines[index] ?? "").trim().startsWith(">")) {
        quote.push((lines[index] ?? "").trim().replace(/^>\s?/, ""));
        index += 1;
      }
      blocks.push(
        <blockquote key={key} className="legal-quote">
          {quote.map((item, itemIndex) => (
            <p key={itemIndex}>{inline(item, `q${key}-${itemIndex}`)}</p>
          ))}
        </blockquote>,
      );
      key += 1;
      continue;
    }
    if (trimmed.startsWith("|")) {
      const tableLines: string[] = [];
      while (index < lines.length && (lines[index] ?? "").trim().startsWith("|")) {
        tableLines.push(lines[index] ?? "");
        index += 1;
      }
      blocks.push(table(tableLines, key));
      key += 1;
      continue;
    }
    const heading = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (heading) {
      const text = inline(heading[2] ?? "", `h${key}`);
      if (heading[1] === "#") blocks.push(<h1 key={key} className="text-3xl">{text}</h1>);
      else if (heading[1] === "##") blocks.push(<h2 key={key} className="text-2xl">{text}</h2>);
      else blocks.push(<h3 key={key} className="text-xl">{text}</h3>);
      key += 1;
      index += 1;
      continue;
    }
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (index < lines.length && /^[-*]\s+/.test((lines[index] ?? "").trim())) {
        items.push((lines[index] ?? "").trim().replace(/^[-*]\s+/, ""));
        index += 1;
      }
      blocks.push(
        <ul key={key} className="bullets">
          {items.map((item, itemIndex) => (
            <li key={itemIndex}>{inline(item, `li${key}-${itemIndex}`)}</li>
          ))}
        </ul>,
      );
      key += 1;
      continue;
    }
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (index < lines.length && /^\d+\.\s+/.test((lines[index] ?? "").trim())) {
        items.push((lines[index] ?? "").trim().replace(/^\d+\.\s+/, ""));
        index += 1;
      }
      blocks.push(
        <ol key={key} className="legal-ol">
          {items.map((item, itemIndex) => (
            <li key={itemIndex}>{inline(item, `ol${key}-${itemIndex}`)}</li>
          ))}
        </ol>,
      );
      key += 1;
      continue;
    }
    const paragraph: string[] = [];
    while (index < lines.length && (lines[index] ?? "").trim() !== "" && !isStructural(lines[index] ?? "")) {
      paragraph.push((lines[index] ?? "").trim());
      index += 1;
    }
    blocks.push(
      <p key={key}>
        {paragraph.map((item, itemIndex) => (
          <span key={itemIndex}>
            {itemIndex > 0 ? <br /> : null}
            {inline(item, `p${key}-${itemIndex}`)}
          </span>
        ))}
      </p>,
    );
    key += 1;
  }
  return <div className="stack">{blocks}</div>;
}

export function LegalDocument({ title, file }: { title: string; file: string }) {
  const full = path.join(process.cwd(), "content", "legal", file);
  const markdown = existsSync(full) ? readFileSync(full, "utf8").trim() : "";
  return (
    <article className="wrap prose-measure py-8 stack">
      <p className="badge badge-amber">Draft v{TERMS_VERSION}, pending lawyer review</p>
      {markdown ? <Markdown source={markdown} /> : (
        <>
          <h1 className="text-3xl">{title}</h1>
          <p>The draft text for this page was not included with the build, so no stand-in policy is shown here.</p>
        </>
      )}
    </article>
  );
}
