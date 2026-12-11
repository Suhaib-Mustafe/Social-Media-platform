import { useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, Play, Plus, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useI18n } from "@/i18n/I18nProvider";
import { IMAGE_TYPES, MAX_MEDIA_BYTES, VIDEO_TYPES } from "@/services/storage.service";

interface MediaUploaderProps {
  files: File[];
  onChange: (files: File[]) => void;
  onError: (messageKey: string) => void;
  maxFiles?: number;
  allowVideo?: boolean;
  disabled?: boolean;
  compact?: boolean;
}

export function MediaUploader({
  files,
  onChange,
  onError,
  maxFiles = 4,
  allowVideo = true,
  disabled,
  compact,
}: MediaUploaderProps) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [previews, setPreviews] = useState<string[]>([]);

  const urls = useMemo(
    () => files.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [files],
  );

  useEffect(() => {
    setPreviews(urls.map((item) => item.url));
    return () => {
      urls.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, [urls]);

  const accept = allowVideo ? [...IMAGE_TYPES, ...VIDEO_TYPES].join(",") : IMAGE_TYPES.join(",");

  function addFiles(incoming: FileList | File[]) {
    if (disabled) return;
    const list = Array.from(incoming);
    if (list.length === 0) return;

    if (files.length + list.length > maxFiles) {
      onError("post.mediaLimit");
      return;
    }

    let videoCount = files.filter((file) => file.type.startsWith("video/")).length;
    for (const file of list) {
      const isVideo = file.type.startsWith("video/");
      const isImage = IMAGE_TYPES.includes(file.type);
      if (!isImage && !(allowVideo && VIDEO_TYPES.includes(file.type))) {
        onError("post.unsupportedFile");
        return;
      }
      if (file.size > MAX_MEDIA_BYTES) {
        onError("post.fileTooLarge");
        return;
      }
      if (isVideo) {
        videoCount += 1;
        if (!allowVideo || videoCount > 1) {
          onError("post.videoLimit");
          return;
        }
      }
    }

    onChange([...files, ...list]);
  }

  return (
    <div className={cn("space-y-2.5", compact && "space-y-2")}>
      {previews.length > 0 && (
        <div
          className={cn(
            "grid gap-2",
            previews.length === 1 ? "grid-cols-1" : "grid-cols-2",
          )}
        >
          {previews.map((url, index) => {
            const file = files[index];
            const isVideo = file?.type.startsWith("video/");
            return (
              <div
                key={`${url}-${index}`}
                className={cn(
                  "group relative overflow-hidden rounded-xl border border-line bg-brand-950/5",
                  previews.length === 1 ? "aspect-video" : "aspect-square",
                )}
              >
                {isVideo ? (
                  <video src={url} className="h-full w-full object-cover" muted playsInline />
                ) : (
                  <img src={url} alt="" className="h-full w-full object-cover" />
                )}
                {isVideo && (
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-950/70 text-white backdrop-blur-sm">
                      <Play className="h-4 w-4 fill-current" />
                    </span>
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onChange(files.filter((_, fileIndex) => fileIndex !== index))}
                  disabled={disabled}
                  aria-label={t("common.remove")}
                  className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-brand-950/75 text-white shadow-sm backdrop-blur-sm transition hover:bg-brand-950"
                >
                  <X className="h-4 w-4" />
                </button>
                <span className="absolute bottom-2 left-2 rounded-full bg-brand-950/70 px-2 py-0.5 text-[0.625rem] font-bold text-white backdrop-blur-sm">
                  {isVideo ? t("common.video") : `${index + 1}/${previews.length}`}
                </span>
              </div>
            );
          })}
          {files.length < maxFiles && (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={disabled}
              className={cn(
                "flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-line-strong bg-cream/40 text-xs font-bold text-muted transition hover:border-brand-800/40 hover:bg-sage-soft/60 hover:text-brand-800",
                previews.length === 1 ? "col-span-1 flex-row" : "col-span-2",
                previews.length === 1 && "min-h-12",
              )}
            >
              <Plus className="h-4 w-4" />
              {t("post.addMedia")}
            </button>
          )}
        </div>
      )}

      {files.length === 0 && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            addFiles(event.dataTransfer.files);
          }}
          className={cn(
            "flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-5 text-center transition",
            dragging
              ? "border-brand-800 bg-sage-soft"
              : "border-line-strong bg-cream/40 hover:border-brand-800/40 hover:bg-sage-soft/50",
          )}
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-brand-800 ring-1 ring-line">
            <ImagePlus className="h-5 w-5" />
          </span>
          <span className="text-xs font-bold text-brand-800">{t("post.addMedia")}</span>
          <span className="text-[0.6875rem] text-muted">{t("post.mediaHint")}</span>
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple
        disabled={disabled}
        className="sr-only"
        onChange={(event) => {
          if (event.target.files) addFiles(event.target.files);
          event.target.value = "";
        }}
      />
    </div>
  );
}
