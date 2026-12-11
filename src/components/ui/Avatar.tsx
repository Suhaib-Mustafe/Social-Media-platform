import { useState } from "react";
import { cn } from "@/lib/cn";
import { initials } from "@/lib/format";

const sizeClasses = {
  xs: "h-7 w-7 text-[0.625rem]",
  sm: "h-9 w-9 text-xs",
  md: "h-11 w-11 text-sm",
  lg: "h-16 w-16 text-lg",
  xl: "h-24 w-24 text-2xl",
} as const;

export type AvatarSize = keyof typeof sizeClasses;

interface AvatarProps {
  src?: string | null;
  name: string;
  username?: string | null;
  size?: AvatarSize;
  className?: string;
  ring?: boolean;
}

export function Avatar({ src, name, username, size = "md", className, ring }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-sage-soft font-extrabold uppercase tracking-wide text-brand-800",
        ring && "ring-2 ring-paper outline outline-1 outline-line",
        sizeClasses[size],
        className,
      )}
      aria-hidden="true"
    >
      {showImage ? (
        <img
          src={src ?? ""}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        initials(name, username ?? undefined)
      )}
    </span>
  );
}
