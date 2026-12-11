import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowLeft, Eye, EyeOff, KeyRound, MailWarning } from "lucide-react";
import { resetPasswordSchema, passwordStrength, type ResetPasswordValues } from "@/lib/validation";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { normalizeError } from "@/lib/errors";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { FullPageLoader } from "@/components/ui/Spinner";
import { cn } from "@/lib/cn";

export function ResetPasswordPage() {
  const { t } = useI18n();
  const { user, loading, updatePassword, signOut } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const password = useWatch({ control, name: "password" }) ?? "";
  const strength = passwordStrength(password);
  const strengthLabels = [
    "",
    t("auth.passwordWeak"),
    t("auth.passwordFair"),
    t("auth.passwordGood"),
    t("auth.passwordStrong"),
  ];
  const strengthColors = ["bg-line", "bg-danger", "bg-amber-500", "bg-brand-600", "bg-brand-800"];

  async function onSubmit(values: ResetPasswordValues) {
    setFormError(null);
    try {
      await updatePassword(values.password);
      toast({ title: t("auth.resetSuccess"), variant: "success" });
      await signOut();
      navigate("/login", { replace: true });
    } catch (error) {
      const normalized = normalizeError(error);
      setFormError(t(`error.${normalized.code}` as Parameters<typeof t>[0]));
    }
  }

  if (loading) return <FullPageLoader label={t("common.loading")} />;

  if (!user) {
    return (
      <div className="animate-fade-in text-center">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-700">
          <MailWarning className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-brand-950">
          {t("auth.resetInvalid")}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">{t("auth.resetInvalidBody")}</p>
        <Link to="/forgot-password" className="mt-6 inline-block">
          <Button icon={<KeyRound className="h-4 w-4" />}>{t("auth.sendResetLink")}</Button>
        </Link>
        <div className="mt-4">
          <Link to="/login" className="text-xs font-bold text-brand-700 hover:underline">
            {t("auth.backToLogin")}
          </Link>
        </div>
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
        {t("auth.resetTitle")}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">{t("auth.resetSubtitle")}</p>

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
          label={t("auth.newPassword")}
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          placeholder="••••••••"
          error={errors.password ? t(errors.password.message as Parameters<typeof t>[0]) : undefined}
          trailing={
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? t("common.hidePassword") : t("common.showPassword")}
              className="flex h-8 w-8 items-center justify-center rounded-full text-subtle hover:bg-brand-950/5 hover:text-brand-950"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
          {...register("password")}
        />
        {password.length > 0 && (
          <div className="-mt-1">
            <div className="flex gap-1">
              {[1, 2, 3, 4].map((step) => (
                <span
                  key={step}
                  className={cn(
                    "h-1 flex-1 rounded-full",
                    step <= strength ? strengthColors[strength] : "bg-line",
                  )}
                />
              ))}
            </div>
            <p className="mt-1 text-[0.6875rem] font-semibold text-muted">
              {t("auth.passwordStrength")}: {strengthLabels[strength]}
            </p>
          </div>
        )}
        <Input
          label={t("auth.confirmPasswordLabel")}
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          placeholder="••••••••"
          error={
            errors.confirmPassword
              ? t(errors.confirmPassword.message as Parameters<typeof t>[0])
              : undefined
          }
          {...register("confirmPassword")}
        />
        <Button type="submit" fullWidth loading={isSubmitting} icon={<KeyRound className="h-4 w-4" />}>
          {t("auth.resetPassword")}
        </Button>
      </form>
    </div>
  );
}
