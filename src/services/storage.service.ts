import { supabase } from "@/lib/supabase/client";
import { AppError, normalizeError } from "@/lib/errors";

export type MediaBucket = "avatars" | "covers" | "post-media" | "community-media";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_MEDIA_BYTES = 25 * 1024 * 1024;

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
export const VIDEO_TYPES = ["video/mp4", "video/webm"];

function extensionFor(file: File) {
  const fromName = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (fromName) return fromName;
  if (file.type === "image/jpeg") return "jpg";
  if (file.type === "image/png") return "png";
  if (file.type === "image/webp") return "webp";
  if (file.type === "video/mp4") return "mp4";
  return "bin";
}

export interface UploadedFile {
  path: string;
  url: string;
  mediaType: "image" | "video";
}

/**
 * None of the expected buckets (`avatars`, `covers`, `post-media`,
 * `community-media`) exist in the live project yet, so storage calls fail
 * with "Bucket not found". Surface that as a schema mismatch with an
 * actionable message instead of a generic unknown error.
 */
function normalizeStorageError(error: unknown) {
  const normalized = normalizeError(error);
  const message =
    typeof error === "object" && error !== null && "message" in error
      ? String((error as { message?: unknown }).message ?? "")
      : "";
  if (/bucket not found/i.test(message) || normalized.code === "not_found") {
    return new AppError(
      "schema_mismatch",
      "storage_unavailable",
      "Supabase Storage is not configured for this project yet.",
    );
  }
  return normalized;
}

export async function uploadFile(
  bucket: MediaBucket,
  userId: string,
  file: File,
  options: { maxBytes?: number; allowVideo?: boolean } = {},
): Promise<UploadedFile> {
  const isImage = IMAGE_TYPES.includes(file.type);
  const isVideo = VIDEO_TYPES.includes(file.type);

  if (!isImage && !isVideo) throw new AppError("validation", "unsupported_file");
  if (isVideo && !options.allowVideo) throw new AppError("validation", "unsupported_file");

  const maxBytes = options.maxBytes ?? MAX_MEDIA_BYTES;
  if (file.size > maxBytes) throw new AppError("validation", "file_too_large");

  const path = `${userId}/${Date.now()}-${crypto.randomUUID()}.${extensionFor(file)}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: "3600",
    contentType: file.type,
    upsert: false,
  });

  if (error) throw normalizeStorageError(error);

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return { path, url: data.publicUrl, mediaType: isVideo ? "video" : "image" };
}

export async function removeFile(bucket: MediaBucket, path: string) {
  const { error } = await supabase.storage.from(bucket).remove([path]);
  if (error) throw normalizeStorageError(error);
}

export function publicUrlFor(bucket: MediaBucket, path: string) {
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
