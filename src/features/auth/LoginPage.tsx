import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Eye, EyeOff, LogIn } from "lucide-react";
import { loginSchema, type LoginValues } from "@/lib/validation";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { normalizeError } from "@/lib/errors";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { GoogleButton } from "./GoogleButton";

export function LoginPage() {
  const { t } = useI18n();
  const { signIn, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [formError, setFormError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const from = (location.state as { from?: string } | null)?.from;

  async function onSubmit(values: LoginValues) {
    setFormError(null);
    try {
      await signIn(values.email, values.password);
      navigate(from && from !== "/login" ? from : "/", { replace: true });
    } catch (error) {
      const normalized = normalizeError(error);
      if (normalized.code === "not_configured") {
        setFormError(t("error.not_configured"));
      } else if (normalized.code === "invalid_credentials") {
        setFormError(t("auth.invalidCredentials"));
      } else if (normalized.code === "email_not_confirmed") {
        navigate(`/verify-email?email=${encodeURIComponent(values.email)}`);
      } else {
        setFormError(t(`error.${normalized.code}` as Parameters<typeof t>[0]));
      }
    }
  }

  async function onGoogle() {
    setFormError(null);
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
    } catch (error) {
      const normalized = normalizeError(error);
      setFormError(
        normalized.code === "network" ? t("error.network") : t("auth.googleUnavailable"),
      );
      setGoogleLoading(false);
    }
  }

  return (
    <div className="animate-fade-in">
      <h1 className="text-[1.85rem] font-extrabold tracking-[-0.04em] text-brand-950">
        {t("auth.signInTitle")}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">{t("auth.signInSubtitle")}</p>

      {formError && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2 rounded-xl border border-danger/20 bg-danger-soft px-3.5 py-3 text-xs font-semibold leading-relaxed text-danger"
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
        <Input
          label={t("auth.passwordLabel")}
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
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

        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="text-xs font-bold text-brand-700 hover:text-brand-800 hover:underline"
          >
            {t("auth.forgotPassword")}
          </Link>
        </div>

        <Button
          type="submit"
          fullWidth
          loading={isSubmitting}
          icon={<LogIn className="h-4 w-4" />}
        >
          {isSubmitting ? t("auth.signingIn") : t("auth.signIn")}
        </Button>
      </form>

      <div className="my-6 flex items-center gap-3">
        <span className="h-px flex-1 bg-line" />
        <span className="text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-subtle">
          {t("auth.or")}
        </span>
        <span className="h-px flex-1 bg-line" />
      </div>

      <GoogleButton loading={googleLoading} onClick={onGoogle} />

      <p className="mt-8 text-center text-sm text-muted">
        {t("auth.noAccount")}{" "}
        <Link to="/signup" className="font-extrabold text-brand-800 hover:underline">
          {t("auth.createAccount")}
        </Link>
      </p>
    </div>
  );
}
