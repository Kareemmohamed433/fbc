import React from 'react';

interface SafeMarkdownTextProps {
  text: string;
  className?: string;
}

const SAFE_URL_RE = /^(https?:\/\/|mailto:|tel:)/i;

function isSafeUrl(url: string): boolean {
  return SAFE_URL_RE.test((url || '').trim());
}

/**
 * Render inline markdown safely (bold **text**, `code`, [label](url), and bare https:// URLs)
 * without dangerouslySetInnerHTML so XSS vectors are prevented.
 */
function renderInlineTokens(line: string, keyPrefix: string): React.ReactNode[] {
  const tokenRe = /(\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+|tel:[^\s)]+)\)|`([^`]+)`|\*\*([^*]+)\*\*|(https?:\/\/[^\s<>()]+))/g;
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRe.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(line.slice(lastIndex, match.index));
    }

    if (match[2] && match[3] && isSafeUrl(match[3])) {
      nodes.push(
        <a
          key={`${keyPrefix}_lnk_${idx++}`}
          href={match[3]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#dfba73] underline underline-offset-2 hover:text-[#fff4dc] break-all font-medium"
        >
          {match[2]}
        </a>
      );
    } else if (match[4]) {
      nodes.push(
        <code
          key={`${keyPrefix}_code_${idx++}`}
          className="px-1.5 py-0.5 rounded bg-[#181820] text-[#dfba73] text-[0.9em]"
          dir="ltr"
        >
          {match[4]}
        </code>
      );
    } else if (match[5]) {
      nodes.push(
        <strong key={`${keyPrefix}_b_${idx++}`} className="font-bold text-white">
          {match[5]}
        </strong>
      );
    } else if (match[6] && isSafeUrl(match[6])) {
      nodes.push(
        <a
          key={`${keyPrefix}_url_${idx++}`}
          href={match[6]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#dfba73] underline underline-offset-2 hover:text-[#fff4dc] break-all font-medium"
          dir="ltr"
        >
          {match[6]}
        </a>
      );
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < line.length) {
    nodes.push(line.slice(lastIndex));
  }
  return nodes;
}

export const SafeMarkdownText: React.FC<SafeMarkdownTextProps> = ({ text, className = '' }) => {
  const lines = String(text || '').split(/\r?\n/);

  return (
    <div className={`space-y-1.5 ${className}`}>
      {lines.map((rawLine, lineIdx) => {
        const trimmed = rawLine.trim();
        if (!trimmed) {
          return <div key={`sp_${lineIdx}`} className="h-1" />;
        }

        // Heading lines (### Title)
        const headingMatch = trimmed.match(/^#{1,4}\s+(.+)$/);
        if (headingMatch) {
          return (
            <div key={`h_${lineIdx}`} className="font-bold text-[#dfba73] pt-1">
              {renderInlineTokens(headingMatch[1], `h_${lineIdx}`)}
            </div>
          );
        }

        // Bullet list items (- item or * item)
        const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);
        if (bulletMatch) {
          return (
            <div key={`li_${lineIdx}`} className="flex items-start gap-2 ps-1">
              <span className="text-[#dfba73] mt-0.5 shrink-0">•</span>
              <span className="flex-1">{renderInlineTokens(bulletMatch[1], `li_${lineIdx}`)}</span>
            </div>
          );
        }

        // Numbered list items (1. item)
        const numMatch = trimmed.match(/^(\d+\.)\s+(.+)$/);
        if (numMatch) {
          return (
            <div key={`ol_${lineIdx}`} className="flex items-start gap-2 ps-1">
              <span className="text-[#dfba73] font-semibold shrink-0">{numMatch[1]}</span>
              <span className="flex-1">{renderInlineTokens(numMatch[2], `ol_${lineIdx}`)}</span>
            </div>
          );
        }

        return (
          <p key={`p_${lineIdx}`} className="leading-relaxed">
            {renderInlineTokens(rawLine, `p_${lineIdx}`)}
          </p>
        );
      })}
    </div>
  );
};
