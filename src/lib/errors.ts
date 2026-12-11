export type AppErrorCode =
  | "not_configured"
  | "network"
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "duplicate"
  | "validation"
  | "email_not_confirmed"
  | "invalid_credentials"
  | "rate_limit"
  | "schema_mismatch"
  | "unknown";

export class AppError extends Error {
  code: AppErrorCode;
  detail?: string;

  constructor(code: AppErrorCode, message?: string, detail?: string) {
    super(message ?? code);
    this.name = "AppError";
    this.code = code;
    this.detail = detail;
  }
}

const NETWORK_PATTERNS = [
  "failed to fetch",
  "networkerror",
  "network request failed",
  "load failed",
  "fetch failed",
  "timeout",
  "aborted",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function normalizeError(error: unknown): AppError {
  if (error instanceof AppError) return error;

  if (error instanceof Error && error.message === "SUPABASE_NOT_CONFIGURED") {
    return new AppError("not_configured");
  }

  if (error instanceof Error) {
    const normalized = error.message.toLowerCase();
    if (NETWORK_PATTERNS.some((pattern) => normalized.includes(pattern))) {
      return new AppError("network", error.message);
    }
  }

  if (isRecord(error)) {
    const code = String(error.code ?? "");
    const message = String(error.message ?? "");
    const status = Number(error.status ?? 0);
    const lower = message.toLowerCase();

    if (code === "23505" || lower.includes("duplicate key")) {
      return new AppError("duplicate", message);
    }
    if (code === "42501" || status === 403) {
      return new AppError("forbidden", message);
    }
    if (code === "PGRST116" || status === 404) {
      return new AppError("not_found", message);
    }
    if (
      code === "42P01" ||
      code === "42703" ||
      code === "PGRST202" ||
      code === "PGRST204" ||
      lower.includes("does not exist") ||
      lower.includes("schema cache")
    ) {
      return new AppError("schema_mismatch", message);
    }
    if (status === 401 || code === "PGRST301") {
      return new AppError("unauthorized", message);
    }
    if (lower.includes("email not confirmed")) {
      return new AppError("email_not_confirmed", message);
    }
    if (lower.includes("invalid login credentials")) {
      return new AppError("invalid_credentials", message);
    }
    if (lower.includes("already registered") || lower.includes("already exists")) {
      return new AppError("duplicate", message);
    }
    if (lower.includes("rate limit") || status === 429) {
      return new AppError("rate_limit", message);
    }
    if (lower.includes("password") && lower.includes("least")) {
      return new AppError("validation", message);
    }
    if (status >= 500) {
      return new AppError("network", message);
    }
  }

  return new AppError("unknown", error instanceof Error ? error.message : undefined);
}
