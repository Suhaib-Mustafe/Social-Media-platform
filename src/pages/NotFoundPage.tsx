import { Link } from "react-router-dom";
import { Compass, Home, SearchX } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { Button } from "@/components/ui/Button";

export function NotFoundPage() {
  const { t } = useI18n();
  useDocumentTitle(t("notFound.title"));

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-cream px-5 py-16 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sage-soft text-brand-800">
        <SearchX className="h-6 w-6" />
      </span>
      <p className="mt-5 text-[0.6875rem] font-extrabold uppercase tracking-[0.18em] text-brand-700">
        404
      </p>
      <h1 className="mt-1 text-2xl font-extrabold tracking-[-0.03em] text-brand-950 sm:text-3xl">
        {t("notFound.title")}
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{t("notFound.body")}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link to="/">
          <Button icon={<Home className="h-4 w-4" />}>{t("nav.home")}</Button>
        </Link>
        <Link to="/explore">
          <Button variant="secondary" icon={<Compass className="h-4 w-4" />}>
            {t("explore.title")}
          </Button>
        </Link>
      </div>
    </div>
  );
}
