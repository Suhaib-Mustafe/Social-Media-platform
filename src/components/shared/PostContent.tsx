import { useState } from "react";
import { Link } from "react-router-dom";
import { tokenizeContent } from "@/lib/format";
import { useI18n } from "@/i18n/I18nProvider";
import { cn } from "@/lib/cn";

interface PostContentProps {
  content: string;
  limit?: number;
  className?: string;
}

export function PostContent({ content, limit = 520, className }: PostContentProps) {
  const { t } = useI18n();
  const [expanded, setExpanded] = useState(false);

  if (!content.trim()) return null;

  const shouldTruncate = content.length > limit;
  const visible = shouldTruncate && !expanded ? `${content.slice(0, limit).trimEnd()}…` : content;
  const tokens = tokenizeContent(visible);

  return (
    <div className={cn("post-content text-[0.9375rem] leading-[1.65] text-brand-950", className)}>
      {tokens.map((token, index) => {
        if (token.type === "text") return <span key={index}>{token.value}</span>;
        if (token.type === "hashtag") {
          return (
            <Link
              key={index}
              to={`/search?q=${encodeURIComponent(`#${token.value}`)}&type=posts`}
              className="font-bold text-brand-700 transition hover:text-brand-800 hover:underline"
            >
              #{token.value}
            </Link>
          );
        }
        return (
          <Link
            key={index}
            to={`/u/${token.value}`}
            className="font-bold text-brand-700 transition hover:text-brand-800 hover:underline"
          >
            @{token.value}
          </Link>
        );
      })}
      {shouldTruncate && (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className="mt-1 block text-xs font-bold text-brand-700 hover:underline"
        >
          {expanded ? t("post.showLess") : t("post.readMore")}
        </button>
      )}
    </div>
  );
}
