import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "soft" | "ghost" | "danger" | "outline";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary:
    "bg-brand-800 text-white border-brand-800 hover:bg-brand-950 hover:border-brand-950 shadow-sm disabled:bg-brand-800/60 disabled:border-brand-800/60",
  secondary:
    "bg-paper text-brand-950 border-line-strong hover:bg-cream hover:border-line-strong",
  soft: "bg-sage-soft text-brand-800 border-sage-soft hover:bg-sage/40 hover:border-sage/40",
  ghost: "bg-transparent text-muted border-transparent hover:bg-brand-950/5 hover:text-brand-950",
  danger:
    "bg-danger text-white border-danger hover:bg-[#8f1c13] hover:border-[#8f1c13] shadow-sm",
  outline:
    "bg-transparent text-brand-800 border-brand-800/30 hover:bg-brand-800/5 hover:border-brand-800/60",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3.5 text-[0.8125rem] gap-1.5 rounded-full",
  md: "h-11 px-5 text-sm gap-2 rounded-full",
  lg: "h-12 px-6 text-[0.9375rem] gap-2 rounded-full",
  icon: "h-10 w-10 rounded-full",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
  iconRight?: ReactNode;
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "primary",
    size = "md",
    loading = false,
    icon,
    iconRight,
    fullWidth,
    className,
    children,
    disabled,
    type = "button",
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex select-none items-center justify-center border font-bold leading-none transition-all duration-150",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-800",
        "disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.985]",
        variants[variant],
        sizes[size],
        fullWidth && "w-full",
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : icon}
      {children}
      {!loading && iconRight}
    </button>
  );
});
