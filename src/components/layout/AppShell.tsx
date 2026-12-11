import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { MailWarning } from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { resendVerification } from "@/services/auth.service";
import { normalizeError } from "@/lib/errors";
import { Button } from "@/components/ui/Button";
import { TopBar } from "./TopBar";
import { Sidebar } from "./Sidebar";
import { RightRail } from "./RightRail";
import { MobileNav } from "./MobileNav";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname]);
  return null;
}

function VerificationBanner() {
  const { user } = useAuth();
  const { t } = useI18n();
  const { toast } = useToast();
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  if (!user || user.email_confirmed_at || !user.email) return null;

  async function resend() {
    if (!user?.email || sending) return;
    setSending(true);
    try {
      await resendVerification(user.email);
      setSent(true);
      toast({ title: t("auth.verifySent"), variant: "success" });
    } catch (error) {
      const normalized = normalizeError(error);
      toast({
        title: t(`error.${normalized.code}` as Parameters<typeof t>[0]),
        variant: "error",
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
      <MailWarning className="h-4 w-4 shrink-0" />
      <span className="min-w-0 flex-1 font-semibold">
        {t("auth.verifyBody", { email: user.email })}
      </span>
      {!sent ? (
        <Button variant="secondary" size="sm" onClick={resend} loading={sending}>
          {t("auth.verifyResend")}
        </Button>
      ) : (
        <span className="font-bold">{t("auth.verifySent")}</span>
      )}
    </div>
  );
}

export function AppShell() {
  const { t } = useI18n();

  return (
    <div className="min-h-dvh bg-cream">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-lg focus:bg-brand-950 focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white"
      >
        {t("common.skipToContent")}
      </a>
      <ScrollToTop />
      <TopBar />
      <div className="mx-auto flex w-full max-w-[1440px] items-start gap-0 px-0 sm:px-4 lg:gap-6 lg:px-6">
        <Sidebar />
        <main
          id="main-content"
          className="min-w-0 flex-1 px-3 pb-28 pt-5 sm:px-0 md:pb-10 lg:max-w-[680px]"
        >
          <div className="mx-auto w-full max-w-[680px]">
            <VerificationBanner />
            <Outlet />
          </div>
        </main>
        <RightRail />
      </div>
      <MobileNav />
    </div>
  );
}
