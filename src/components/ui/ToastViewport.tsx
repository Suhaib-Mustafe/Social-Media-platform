import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { cn } from "@/lib/cn";
import { useI18n } from "@/i18n/I18nProvider";
import { useToast, type ToastVariant } from "./ToastProvider";

const icons: Record<ToastVariant, typeof Info> = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

const tones: Record<ToastVariant, string> = {
  success: "bg-brand-800 text-white",
  error: "bg-danger text-white",
  warning: "bg-amber-600 text-white",
  info: "bg-brand-950 text-white",
};

export function ToastViewport() {
  const { toasts, dismiss } = useToast();
  const { t } = useI18n();

  if (toasts.length === 0 || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="pointer-events-none fixed inset-x-3 top-3 z-[100] flex flex-col items-center gap-2 sm:left-auto sm:right-4 sm:top-20 sm:w-[22rem]"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((toast) => {
        const Icon = icons[toast.variant ?? "info"];
        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex w-full items-start gap-3 rounded-xl bg-paper p-3.5 shadow-float ring-1 ring-line animate-toast-in"
          >
            <span
              className={cn(
                "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
                tones[toast.variant ?? "info"],
              )}
            >
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[0.8125rem] font-bold leading-snug text-brand-950">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-muted">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label={t("a11y.closeToast")}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-subtle transition hover:bg-brand-950/5 hover:text-brand-950"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>,
    document.body,
  );
}
