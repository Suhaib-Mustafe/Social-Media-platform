export function initials(name: string, username?: string): string {
  const source = name.trim() || username?.trim() || "?";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function displayName(profile?: { full_name?: string | null; username?: string | null } | null) {
  if (!profile) return "";
  return profile.full_name?.trim() || profile.username || "";
}

const rtfCache = new Map<string, Intl.RelativeTimeFormat>();

export function relativeTime(value: string, locale = "en"): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const now = Date.now();
  const diff = date.getTime() - now;
  const abs = Math.abs(diff);

  if (abs < 45_000) return locale === "so" ? "Hadda" : "Just now";

  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ["year", 31_536_000_000],
    ["month", 2_592_000_000],
    ["week", 604_800_000],
    ["day", 86_400_000],
    ["hour", 3_600_000],
    ["minute", 60_000],
  ];

  let key = `${locale}`;
  if (!rtfCache.has(key)) rtfCache.set(key, new Intl.RelativeTimeFormat(locale, { numeric: "auto" }));
  const formatter = rtfCache.get(key)!;

  for (const [unit, ms] of units) {
    if (abs >= ms) {
      return formatter.format(Math.round(diff / ms), unit);
    }
  }
  return formatter.format(Math.round(diff / 1000), "second");
}

export function formatDate(value: string, locale = "en"): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale === "so" ? "so-SO" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatNumber(value: number, locale = "en"): string {
  return new Intl.NumberFormat(locale === "so" ? "so-SO" : "en-GB", {
    notation: value >= 10_000 ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(value);
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export const HASHTAG_REGEX = /(^|\s)#([\p{L}\p{N}_]{1,50})/gu;
export const MENTION_REGEX = /(^|\s)@([a-zA-Z0-9_]{1,30})/g;

export function extractHashtags(content: string): string[] {
  const tags = new Set<string>();
  for (const match of content.matchAll(HASHTAG_REGEX)) {
    tags.add(match[2].toLowerCase());
  }
  return [...tags];
}

export function extractMentions(content: string): string[] {
  const mentions = new Set<string>();
  for (const match of content.matchAll(MENTION_REGEX)) {
    mentions.add(match[2].toLowerCase());
  }
  return [...mentions];
}

export type ContentToken =
  | { type: "text"; value: string }
  | { type: "hashtag"; value: string }
  | { type: "mention"; value: string };

export function tokenizeContent(content: string): ContentToken[] {
  const tokens: ContentToken[] = [];
  const pattern = /(#[\p{L}\p{N}_]{1,50}|@[a-zA-Z0-9_]{1,30})/gu;
  let lastIndex = 0;
  for (const match of content.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      tokens.push({ type: "text", value: content.slice(lastIndex, index) });
    }
    const raw = match[0];
    tokens.push({
      type: raw.startsWith("#") ? "hashtag" : "mention",
      value: raw.slice(1),
    });
    lastIndex = index + raw.length;
  }
  if (lastIndex < content.length) {
    tokens.push({ type: "text", value: content.slice(lastIndex) });
  }
  return tokens;
}

export function truncate(value: string, length: number): string {
  if (value.length <= length) return value;
  return `${value.slice(0, length - 1).trimEnd()}…`;
}

export function safeExternalUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const withProtocol = /^https?:\/\//i.test(value) ? value : `https://${value}`;
    const parsed = new URL(withProtocol);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}
