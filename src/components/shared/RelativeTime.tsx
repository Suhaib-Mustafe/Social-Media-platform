import { useI18n } from "@/i18n/I18nProvider";
import { relativeTime } from "@/lib/format";

export function RelativeTime({ value, className }: { value: string; className?: string }) {
  const { language } = useI18n();
  return (
    <time dateTime={value} title={new Date(value).toLocaleString()} className={className}>
      {relativeTime(value, language)}
    </time>
  );
}
