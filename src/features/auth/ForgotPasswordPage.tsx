import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowLeft, MailCheck, Send } from "lucide-react";
import { forgotPasswordSchema, type ForgotPasswordValues } from "@/lib/validation";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { normalizeError } from "@/lib/errors";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export function ForgotPasswordPage() {
  const { t } = useI18n();
  const { requestPasswordReset } = useAuth();
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit(values: ForgotPasswordValues) {
    setFormError(null);
    try {
      await requestPasswordReset(values.email);
      setSent(true);
    } catch (error) {
      const normalized = normalizeError(error);
      setFormError(t(`error.${normalized.code}` as Parameters<typeof t>[0]));
    }
  }

  if (sent) {
    return (
      <div className="animate-fade-in text-center">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-sage-soft text-brand-800">
          <MailCheck className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-brand-950">
          {t("auth.resetSent")}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">{t("auth.resetEmailBody")}</p>
        <Link to="/login" className="mt-6 inline-block">
          <Button variant="secondary" icon={<ArrowLeft className="h-4 w-4" />}>
            {t("auth.backToLogin")}
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <Link
        to="/login"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-brand-950"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {t("auth.backToLogin")}
      </Link>
      <h1 className="text-[1.85rem] font-extrabold tracking-[-0.04em] text-brand-950">
        {t("auth.resetPassword")}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">{t("auth.signInSubtitle")}</p>

      {formError && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2 rounded-xl bg-danger-soft px-3.5 py-3 text-xs font-semibold text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
        <Input
          label={t("auth.emailLabel")}
          type="email"
          autoComplete="email"
          placeholder="name@example.com"
          error={errors.email ? t(errors.email.message as Parameters<typeof t>[0]) : undefined}
          {...register("email")}
        />
        <Button type="submit" fullWidth loading={isSubmitting} icon={<Send className="h-4 w-4" />}>
          {t("auth.sendResetLink")}
        </Button>
      </form>
    </div>
  );
}
