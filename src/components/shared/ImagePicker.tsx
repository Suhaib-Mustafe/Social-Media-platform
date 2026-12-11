import { useEffect, useMemo, useRef } from "react";
import { ImagePlus, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useI18n } from "@/i18n/I18nProvider";
import { IMAGE_TYPES } from "@/services/storage.service";

interface ImagePickerProps {
  file: File | null;
  onChange: (file: File | null) => void;
  currentUrl?: string | null;
  label: string;
  hint?: string;
  aspect?: "cover" | "square";
  disabled?: boolean;
}

export function ImagePicker({
  file,
  onChange,
  currentUrl,
  label,
  hint,
  aspect = "square",
  disabled,
}: ImagePickerProps) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const src = preview ?? currentUrl ?? null;

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="label mb-0">{label}</span>
        {src && (
          <button
            type="button"
            onClick={() => onChange(null)}
            disabled={disabled}
            className="text-[0.6875rem] font-bold text-muted hover:text-danger"
          >
            {t("common.remove")}
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={disabled}
        className={cn(
          "relative flex w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-line-strong bg-cream/50 text-muted transition hover:border-brand-800/40 hover:bg-sage-soft/50",
          aspect === "cover" ? "aspect-[3/1]" : "aspect-square max-w-28",
        )}
      >
        {src ? (
          <img src={src} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-1.5 p-3 text-center">
            <ImagePlus className="h-5 w-5" />
            <span className="text-[0.6875rem] font-bold">{label}</span>
          </span>
        )}
        {src && (
          <span className="absolute inset-0 flex items-center justify-center bg-brand-950/0 opacity-0 transition hover:bg-brand-950/35 hover:opacity-100">
            <ImagePlus className="h-5 w-5 text-white" />
          </span>
        )}
      </button>
      {hint && <p className="hint">{hint}</p>}
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        className="sr-only"
        onChange={(event) => {
          const next = event.target.files?.[0] ?? null;
          if (next && next.size > 5 * 1024 * 1024) {
            onChange(null);
          } else {
            onChange(next);
          }
          event.target.value = "";
        }}
      />
      {file && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="mt-1 inline-flex items-center gap-1 text-[0.625rem] font-bold text-danger hover:underline"
        >
          <X className="h-3 w-3" />
          {t("common.remove")}
        </button>
      )}
    </div>
  );
}
