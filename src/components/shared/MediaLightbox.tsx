import { useEffect } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { createPortal } from "react-dom";
import type { PostMedia } from "@/types/models";
import { useI18n } from "@/i18n/I18nProvider";

export function MediaLightbox({
  items,
  index,
  onClose,
  onIndexChange,
}: {
  items: PostMedia[];
  index: number;
  onClose: () => void;
  onIndexChange: (index: number) => void;
}) {
  const { t } = useI18n();
  const item = items[index];

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft" && index > 0) onIndexChange(index - 1);
      if (event.key === "ArrowRight" && index < items.length - 1) onIndexChange(index + 1);
    }
    document.addEventListener("keydown", onKeyDown);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = overflow;
    };
  }, [index, items.length, onClose, onIndexChange]);

  if (!item) return null;

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-brand-950/92 p-4 backdrop-blur-sm">
      <button
        type="button"
        onClick={onClose}
        aria-label={t("common.close")}
        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
      >
        <X className="h-5 w-5" />
      </button>

      {index > 0 && (
        <button
          type="button"
          onClick={() => onIndexChange(index - 1)}
          aria-label={t("common.back")}
          className="absolute left-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:left-6"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
      )}

      <div className="max-h-[88vh] max-w-5xl">
        {item.media_type === "video" ? (
          <video
            key={item.id}
            src={item.url}
            controls
            autoPlay
            playsInline
            className="max-h-[88vh] w-full rounded-lg"
          />
        ) : (
          <img
            key={item.id}
            src={item.url}
            alt=""
            className="max-h-[88vh] w-auto max-w-full rounded-lg object-contain"
          />
        )}
      </div>

      {index < items.length - 1 && (
        <button
          type="button"
          onClick={() => onIndexChange(index + 1)}
          aria-label={t("common.next")}
          className="absolute right-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:right-6"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      )}
    </div>,
    document.body,
  );
}
