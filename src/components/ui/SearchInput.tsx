import { Search, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useI18n } from "@/i18n/I18nProvider";

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  autoFocus?: boolean;
  className?: string;
  size?: "md" | "lg";
  id?: string;
}

export function SearchInput({
  value,
  onChange,
  onSubmit,
  placeholder,
  ariaLabel,
  autoFocus,
  className,
  size = "md",
  id,
}: SearchInputProps) {
  const { t } = useI18n();

  const content = (
    <div className={cn("relative", className)}>
      <Search
        className={cn(
          "pointer-events-none absolute top-1/2 -translate-y-1/2 text-subtle",
          size === "lg" ? "left-4 h-5 w-5" : "left-3.5 h-4 w-4",
        )}
        aria-hidden="true"
      />
      <input
        id={id}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder ?? t("common.searchPlaceholder")}
        aria-label={ariaLabel ?? t("common.search")}
        autoFocus={autoFocus}
        autoComplete="off"
        className={cn(
          "field rounded-full bg-paper pr-10",
          size === "lg" ? "h-13 pl-12 text-[0.9375rem]" : "h-10 pl-10 text-sm",
        )}
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            onChange("");
            if (onSubmit) onSubmit("");
          }}
          aria-label={t("common.dismiss")}
          className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-subtle transition hover:bg-brand-950/5 hover:text-brand-950"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );

  if (!onSubmit) return content;

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(value);
      }}
    >
      {content}
    </form>
  );
}
