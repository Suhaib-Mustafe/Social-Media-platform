import { Brand, BrandMark } from "@/components/shared/Brand";
import { useI18n } from "@/i18n/I18nProvider";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/features/auth/AuthProvider";
import { isSupabaseConfigured } from "@/lib/supabase/client";

export function SupabaseConfigScreen() {
  const { t } = useI18n();
  const { configured } = useAuth();

  if (isSupabaseConfigured && configured) return null;

  return (
    <div className="flex min-h-dvh flex-col bg-cream">
      <header className="border-b border-line bg-cream/90">
        <div className="mx-auto flex h-16 max-w-5xl items-center px-5">
          <Brand />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-5 py-16">
        <div className="surface p-6 sm:p-8">
          <BrandMark className="mb-5 h-12 w-12" />
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-brand-950">
            {t("error.configTitle")}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">{t("error.configBody")}</p>
          <ol className="mt-6 space-y-3">
            {[t("error.configStep1"), t("error.configStep2"), t("error.configStep3")].map((step, index) => (
              <li key={step} className="flex items-start gap-3 text-sm font-semibold text-brand-950">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sage-soft text-xs font-extrabold text-brand-800">
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
          <pre className="mt-6 overflow-x-auto rounded-xl bg-brand-950 p-4 text-xs leading-relaxed text-accent">
{`VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=`}
          </pre>
          <p className="mt-5 text-xs leading-relaxed text-subtle">{t("error.schemaBody")}</p>
          <Button className="mt-5" onClick={() => window.location.reload()}>
            {t("common.retry")}
          </Button>
        </div>
      </main>
    </div>
  );
}
