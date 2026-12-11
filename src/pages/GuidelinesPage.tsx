import { Link } from "react-router-dom";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { Brand } from "@/components/shared/Brand";
import { Button } from "@/components/ui/Button";

export function GuidelinesPage() {
  const { t } = useI18n();
  const sections = [
    { title: t("guidelines.respectTitle"), body: t("guidelines.respectBody") },
    { title: t("guidelines.safetyTitle"), body: t("guidelines.safetyBody") },
    { title: t("guidelines.contentTitle"), body: t("guidelines.contentBody") },
    { title: t("guidelines.enforcementTitle"), body: t("guidelines.enforcementBody") },
  ];

  return (
    <div className="min-h-dvh bg-cream">
      <header className="border-b border-line bg-cream/90">
        <div className="mx-auto flex h-16 max-w-3xl items-center px-5">
          <Brand />
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-10 sm:py-14">
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-sage-soft text-brand-800">
          <ShieldCheck className="h-5.5 w-5.5" />
        </div>
        <h1 className="text-3xl font-extrabold tracking-[-0.04em] text-brand-950">
          {t("guidelines.title")}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">{t("guidelines.intro")}</p>

        <div className="mt-8 space-y-3">
          {sections.map((section) => (
            <section key={section.title} className="surface p-5">
              <h2 className="text-[0.9375rem] font-extrabold text-brand-950">{section.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{section.body}</p>
            </section>
          ))}
        </div>

        <Link to="/" className="mt-8 inline-block">
          <Button variant="secondary" icon={<ArrowLeft className="h-4 w-4" />}>
            {t("guidelines.back")}
          </Button>
        </Link>
      </main>
    </div>
  );
}
