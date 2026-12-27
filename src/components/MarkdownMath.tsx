import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { safeExternalUrl } from "../lib/api";

interface MarkdownMathProps {
  content: string;
  compact?: boolean;
}

export function MarkdownMath({ content, compact = false }: MarkdownMathProps) {
  return (
    <div className={`govprep-prose ${compact ? "text-xs leading-relaxed" : ""}`}>
      <ReactMarkdown
        remarkPlugins={[remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          a: ({ href, children }) => {
            const safe = href ? safeExternalUrl(href) : null;
            if (!safe) {
              return <span className="text-[#9B8CFF]">{children}</span>;
            }
            return (
              <a
                href={safe}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#48C8FF] underline decoration-[#48C8FF]/40 underline-offset-2 hover:text-[#9B8CFF]"
              >
                {children}
              </a>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
