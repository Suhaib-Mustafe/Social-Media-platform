import { Link } from "react-router-dom";
import { cn } from "@/lib/cn";
import { useI18n } from "@/i18n/I18nProvider";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      role="img"
      aria-hidden="true"
      className={cn("h-9 w-9", className)}
    >
      <rect width="40" height="40" rx="11" fill="#071A17" />
      <path
        d="M25.30 10.5h-11a6 6 0 0 0-6 6v3.2a6 6 0 0 0 6 6h1.1v4.1a1 1 0 0 0 1.7.7l4.4-4.8h3.8a6 6 0 0 0 6-6v-3.2a6 6 0 0 0-6-6Z"
        fill="#36E0B5"
      />
      <path
        d="M14.7 17.2h10.6M14.7 21h7.1"
        stroke="#071A17"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <circle cx="30.4" cy="30.2" r="2.6" fill="#B8D8C8" />
    </svg>
  );
}

export function Brand({
  compact = false,
  className,
  to = "/",
}: {
  compact?: boolean;
  className?: string;
  to?: string;
}) {
  const { t } = useI18n();
  return (
    <Link
      to={to}
      aria-label={t("app.name")}
      className={cn("inline-flex items-center gap-2.5 rounded-lg", className)}
    >
      <BrandMark className={compact ? "h-8 w-8" : "h-9 w-9"} />
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="text-[1.15rem] font-extrabold tracking-[-0.045em] text-brand-950">
            wadaag<span className="text-brand-600">.</span>
          </span>
          <span className="mt-0.5 hidden text-[0.5625rem] font-bold uppercase tracking-[0.18em] text-subtle sm:block">
            {t("app.tagline")}
          </span>
        </span>
      )}
    </Link>
  );
}
