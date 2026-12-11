import { useId } from "react";
import { cn } from "@/lib/cn";

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  className?: string;
  hideLabel?: boolean;
}

export function Switch({ checked, onChange, label, description, disabled, className, hideLabel }: SwitchProps) {
  const id = useId();
  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <div className={cn("min-w-0", hideLabel && "sr-only")}>
        <label htmlFor={id} className="block cursor-pointer text-sm font-bold text-brand-950">
          {label}
        </label>
        {description && <p className="mt-1 text-xs leading-relaxed text-muted">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-150",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-800 disabled:opacity-50",
          checked ? "border-brand-800 bg-brand-800" : "border-line-strong bg-[#e9e9df]",
        )}
      >
        <span
          className={cn(
            "inline-block h-4.5 w-4.5 rounded-full bg-white shadow-sm transition-transform duration-150",
            checked ? "translate-x-[1.45rem]" : "translate-x-[0.2rem]",
          )}
        />
      </button>
    </div>
  );
}
