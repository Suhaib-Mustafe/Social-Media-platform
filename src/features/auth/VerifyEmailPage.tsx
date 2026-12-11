import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, MailCheck, Send } from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { resendVerification } from "@/services/auth.service";
import { normalizeError } from "@/lib/errors";
import { Button } from "@/components/ui/Button";

export function VerifyEmailPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const [params] = useSearchParams();
  const email = params.get("email") ?? user?.email ?? "";
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const isVerified = Boolean(user?.email_confirmed_at);

  async function resend() {
    if (!email || sending) return;
    setSending(true);
    try {
      await resendVerification(email);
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

  if (isVerified) {
    return (
      <div className="animate-fade-in text-center">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-sage-soft text-brand-800">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-brand-950">
          {t("auth.verifyTitle")}
        </h1>
        <p className="mt-2 text-sm text-muted">{t("auth.emailVerified")}</p>
        <Link to="/" className="mt-6 inline-block">
          <Button>{t("nav.home")}</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="animate-fade-in text-center">
      <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-sage-soft text-brand-800">
        <MailCheck className="h-6 w-6" />
      </div>
      <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-brand-950">
        {t("auth.verifyTitle")}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        {email ? t("auth.verifyBody", { email }) : t("auth.verifyBodyNoEmail")}
      </p>

      <div className="mt-6 space-y-2">
        <Button
          fullWidth
          variant="secondary"
          onClick={resend}
          loading={sending}
          disabled={!email || sent}
          icon={<Send className="h-4 w-4" />}
        >
          {sent ? t("auth.verifySent") : t("auth.verifyResend")}
        </Button>
        <Link to="/login" className="block">
          <Button variant="ghost" fullWidth icon={<ArrowLeft className="h-4 w-4" />}>
            {t("auth.backToLogin")}
          </Button>
        </Link>
      </div>
    </div>
  );
}
