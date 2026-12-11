import { AlertTriangle, RotateCcw, WifiOff } from "lucide-react";
import { normalizeError, type AppError } from "@/lib/errors";
import { useI18n } from "@/i18n/I18nProvider";
import { Button } from "./Button";

export function ErrorState({
  error,
  onRetry,
  compact,
  title,
}: {
  error: unknown;
  onRetry?: () => void;
  compact?: boolean;
  title?: string;
}) {
  const { t } = useI18n();
  const normalized: AppError = error instanceof Error && "code" in error
    ? (error as AppError)
    : normalizeError(error);
  const isNetwork = normalized.code === "network";
  const message = t(`error.${normalized.code}` as Parameters<typeof t>[0]);

  return (
    <div
      role="alert"
      className={
        compact
          ? "flex items-start gap-3 rounded-xl border border-line bg-paper p-4"
          : "flex flex-col items-center justify-center px-5 py-14 text-center"
      }
    >
      <div
        className={
          compact
            ? "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-danger-soft text-danger"
            : "mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-soft text-danger"
        }
      >
        {isNetwork ? <WifiOff className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
      </div>
      <div className={compact ? "min-w-0" : "contents"}>
        <h3 className={compact ? "text-sm font-bold text-brand-950" : "text-[0.9375rem] font-extrabold text-brand-950"}>
          {title ?? t("common.error")}
        </h3>
        <p className={compact ? "mt-0.5 text-xs leading-relaxed text-muted" : "mt-1.5 max-w-md text-[0.8125rem] leading-relaxed text-muted"}>
          {message}
        </p>
        {normalized.code === "schema_mismatch" && (
          <p className="mt-2 text-xs leading-relaxed text-muted">{t("error.schemaBody")}</p>
        )}
        {onRetry && (
          <div className={compact ? "mt-3" : "mt-5"}>
            <Button variant="secondary" size="sm" onClick={onRetry} icon={<RotateCcw className="h-3.5 w-3.5" />}>
              {t("common.retry")}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
