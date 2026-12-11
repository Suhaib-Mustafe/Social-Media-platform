import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type Tone = "neutral" | "brand" | "accent" | "warning" | "danger" | "muted";

const tones: Record<Tone, string> = {
  neutral: "bg-brand-950/5 text-brand-950 border-transparent",
  brand: "bg-sage-soft text-brand-800 border-transparent",
  accent: "bg-accent-soft text-accent-ink border-transparent",
  warning: "bg-amber-50 text-amber-800 border-amber-200/60",
  danger: "bg-danger-soft text-danger border-transparent",
  muted: "bg-transparent text-muted border-line",
};

export function Badge({
  children,
  tone = "neutral",
  className,
  icon,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
  icon?: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.6875rem] font-bold leading-5",
        tones[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}
