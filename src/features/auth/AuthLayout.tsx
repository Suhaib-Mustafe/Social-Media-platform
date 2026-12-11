import { Link, Outlet } from "react-router-dom";
import { CheckCircle2, Globe2 } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { Brand, BrandMark } from "@/components/shared/Brand";
import { cn } from "@/lib/cn";

export function AuthLayout() {
  const { t, language, setLanguage } = useI18n();

  return (
    <div className="min-h-dvh bg-cream lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <aside className="relative hidden overflow-hidden bg-brand-950 px-10 py-12 lg:flex lg:flex-col xl:px-16">
        <div className="absolute inset-0" aria-hidden="true">
          <div className="absolute -right-24 -top-20 h-[26rem] w-[26rem] rounded-full border border-white/10" />
          <div className="absolute -right-10 top-0 h-[20rem] w-[20rem] rounded-full bg-brand-800/60" />
          <div className="absolute -bottom-32 -left-20 h-[24rem] w-[24rem] rounded-full bg-brand-800/40" />
          <div className="absolute bottom-16 right-16 h-32 w-32 rounded-full bg-accent/10" />
          <svg className="absolute bottom-0 left-0 w-full opacity-30" viewBox="0 0 900 240" fill="none">
            <path d="M0 190c140-90 260-90 400 0s270 90 400 0 200-90 300-40v90H0Z" fill="#0B5F59" />
            <path d="M0 220c160-70 290-60 430 10s280 60 470-20v30H0Z" fill="#36E0B5" fillOpacity=".18" />
          </svg>
        </div>

        <div className="relative flex items-center gap-2.5">
          <BrandMark className="h-10 w-10" />
          <span className="text-[1.4rem] font-extrabold tracking-[-0.045em] text-white">
            wadaag<span className="text-accent">.</span>
          </span>
        </div>

        <div className="relative my-auto max-w-md py-16">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-sage">
            <Globe2 className="h-3.5 w-3.5" />
            {t("app.tagline")}
          </p>
          <h1 className="text-[2.6rem] font-extrabold leading-[1.08] tracking-[-0.045em] text-white xl:text-[3rem]">
            {t("auth.authHeroTitle")}
          </h1>
          <p className="mt-5 max-w-sm text-[0.9375rem] leading-relaxed text-sage">
            {t("auth.authHeroBody")}
          </p>
          <ul className="mt-9 space-y-3.5">
            {[t("auth.authFeature1"), t("auth.authFeature2"), t("auth.authFeature3")].map((feature) => (
              <li key={feature} className="flex items-center gap-3 text-sm font-semibold text-white/90">
                <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-accent" />
                {feature}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-[0.6875rem] font-semibold tracking-wide text-white/40">
          © 2026 WADAAG · {t("app.description")}
        </p>
      </aside>

      <div className="flex min-h-dvh flex-col">
        <header className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:justify-end">
          <div className="lg:hidden">
            <Brand />
          </div>
          <div className="flex items-center gap-1 rounded-full border border-line bg-paper/80 p-1">
            {(["so", "en"] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLanguage(code)}
                className={cn(
                  "rounded-full px-2.5 py-1 text-[0.6875rem] font-extrabold transition",
                  language === code
                    ? "bg-brand-950 text-white"
                    : "text-muted hover:text-brand-950",
                )}
              >
                {code === "so" ? "SO" : "EN"}
              </button>
            ))}
          </div>
        </header>

        <main className="flex flex-1 flex-col items-center justify-center px-4 pb-14 sm:px-6">
          <div className="w-full max-w-[26rem]">
            <Outlet />
          </div>
        </main>

        <footer className="px-6 pb-6 text-center text-[0.6875rem] font-semibold text-subtle">
          <Link to="/" className="hover:text-brand-950">
            {t("app.name")}
          </Link>{" "}
          · {t("app.tagline")}
        </footer>
      </div>
    </div>
  );
}
