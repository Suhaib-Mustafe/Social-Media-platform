import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/cn";

interface FieldChrome {
  label?: string;
  hint?: ReactNode;
  error?: string;
  optionalLabel?: string;
  containerClassName?: string;
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement>, FieldChrome {
  leadingIcon?: ReactNode;
  trailing?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    hint,
    error,
    optionalLabel,
    containerClassName,
    leadingIcon,
    trailing,
    className,
    id,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const describedBy = error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined;

  return (
    <div className={cn("w-full", containerClassName)}>
      {label && (
        <label htmlFor={fieldId} className="label">
          {label}
          {optionalLabel && (
            <span className="ml-1.5 font-medium text-subtle">({optionalLabel})</span>
          )}
        </label>
      )}
      <div className="relative">
        {leadingIcon && (
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-subtle">
            {leadingIcon}
          </span>
        )}
        <input
          ref={ref}
          id={fieldId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "field h-11",
            Boolean(leadingIcon) && "pl-10",
            Boolean(trailing) && "pr-11",
            Boolean(error) && "field--error",
            className,
          )}
          {...props}
        />
        {trailing && <span className="absolute inset-y-0 right-2 flex items-center">{trailing}</span>}
      </div>
      {error ? (
        <p id={`${fieldId}-error`} className="error-text">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${fieldId}-hint`} className="hint">
            {hint}
          </p>
        )
      )}
    </div>
  );
});

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement>,
    FieldChrome {}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, hint, error, optionalLabel, containerClassName, className, id, ...props },
  ref,
) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const describedBy = error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined;

  return (
    <div className={cn("w-full", containerClassName)}>
      {label && (
        <label htmlFor={fieldId} className="label">
          {label}
          {optionalLabel && (
            <span className="ml-1.5 font-medium text-subtle">({optionalLabel})</span>
          )}
        </label>
      )}
      <textarea
        ref={ref}
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn("field min-h-28 resize-y", error && "field--error", className)}
        {...props}
      />
      {error ? (
        <p id={`${fieldId}-error`} className="error-text">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${fieldId}-hint`} className="hint">
            {hint}
          </p>
        )
      )}
    </div>
  );
});
