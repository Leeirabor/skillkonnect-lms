import { TERMS_VERSION } from "@/lib/copy";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { ReactNode } from "react";

function inline(text: string, key: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|\*\*([^*]+)\*\*/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let index = 0;
  while ((match = pattern.exec(text))) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    if (match[1] && match[2]) {
      nodes.push(
        <a key={`${key}-${index}`} href={match[2]}>
          {match[1]}
        </a>,
      );
    } else if (match[3]) {
      nodes.push(<strong key={`${key}-${index}`}>{match[3]}</strong>);
    }
    last = match.index + match[0].length;
    index += 1;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function Markdown({ source }: { source: string }) {
  const blocks = source.replace(/\r\n/g, "\n").split(/\n{2,}/);
  return (
    <div className="stack">
      {blocks.map((block, index) => {
        const lines = block.split("\n");
        const heading = /^(#{1,3})\s+(.+)$/.exec(lines[0] ?? "");
        if (heading && lines.length === 1) {
          const text = inline(heading[2] ?? "", `h${index}`);
          if (heading[1] === "#") return <h1 key={index} className="text-3xl">{text}</h1>;
          if (heading[1] === "##") return <h2 key={index} className="text-2xl">{text}</h2>;
          return <h3 key={index} className="text-xl">{text}</h3>;
        }
        if (lines.every((line) => /^[-*]\s+/.test(line))) {
          return (
            <ul key={index} className="bullets">
              {lines.map((line, item) => (
                <li key={item}>{inline(line.replace(/^[-*]\s+/, ""), `li${index}-${item}`)}</li>
              ))}
            </ul>
          );
        }
        if (lines.every((line) => /^\d+\.\s+/.test(line))) {
          return (
            <ol key={index} className="stack list-decimal pl-5">
              {lines.map((line, item) => (
                <li key={item}>{inline(line.replace(/^\d+\.\s+/, ""), `ol${index}-${item}`)}</li>
              ))}
            </ol>
          );
        }
        return <p key={index}>{inline(lines.join(" "), `p${index}`)}</p>;
      })}
    </div>
  );
}

export function LegalDocument({ title, file }: { title: string; file: string }) {
  const full = path.join(process.cwd(), "content", "legal", file);
  const markdown = existsSync(full) ? readFileSync(full, "utf8").trim() : "";
  return (
    <article className="wrap prose-measure py-8 stack">
      <p className="badge badge-amber">Draft v{TERMS_VERSION}, pending lawyer review</p>
      <h1 className="text-3xl">{title}</h1>
      {markdown ? <Markdown source={markdown} /> : <p>The draft text for this page was not included with the build, so no stand-in policy is shown here.</p>}
    </article>
  );
}
