import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface TabItem<T extends string = string> {
  value: T;
  label: ReactNode;
  count?: number;
}

interface TabsProps<T extends string> {
  items: Array<TabItem<T>>;
  value: T;
  onChange: (value: T) => void;
  variant?: "underline" | "pill";
  ariaLabel: string;
  className?: string;
}

export function Tabs<T extends string>({
  items,
  value,
  onChange,
  variant = "underline",
  ariaLabel,
  className,
}: TabsProps<T>) {
  function onKeyDown(event: ReactKeyboardEvent, index: number) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const next = (index + direction + items.length) % items.length;
    onChange(items[next].value);
    const tabs = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    tabs?.[next]?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        variant === "underline"
          ? "flex items-center gap-1 border-b border-line"
          : "inline-flex items-center gap-1 rounded-full bg-white/70 p-1 ring-1 ring-line",
        className,
      )}
    >
      {items.map((item, index) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            role="tab"
            type="button"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(item.value)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              "relative inline-flex items-center justify-center gap-1.5 whitespace-nowrap font-bold transition-colors",
              variant === "underline"
                ? "min-h-11 px-3 text-[0.8125rem] text-muted after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full hover:text-brand-950"
                : "min-h-9 rounded-full px-3.5 text-xs",
              variant === "underline" && active && "text-brand-950 after:bg-brand-800",
              variant === "pill" && (active ? "bg-brand-950 text-white" : "text-muted hover:text-brand-950"),
            )}
          >
            {item.label}
            {typeof item.count === "number" && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[0.625rem] font-extrabold leading-none",
                  variant === "underline"
                    ? active
                      ? "bg-brand-100 text-brand-800"
                      : "bg-brand-950/5 text-muted"
                    : active
                      ? "bg-white/20 text-white"
                      : "bg-brand-950/5 text-muted",
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
