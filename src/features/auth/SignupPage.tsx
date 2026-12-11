import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Check, Eye, EyeOff, Loader2, UserPlus, X } from "lucide-react";
import { signupSchema, passwordStrength, USERNAME_PATTERN, type SignupValues } from "@/lib/validation";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { isUsernameAvailable } from "@/services/auth.service";
import { normalizeError } from "@/lib/errors";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { GoogleButton } from "./GoogleButton";
import { cn } from "@/lib/cn";

type Availability = "idle" | "checking" | "available" | "taken" | "error";

export function SignupPage() {
  const { t } = useI18n();
  const { signUp, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [formError, setFormError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [availability, setAvailability] = useState<Availability>("idle");

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      fullName: "",
      username: "",
      email: "",
      password: "",
      confirmPassword: "",
      acceptedTerms: false as unknown as true,
    },
  });

  const username = useWatch({ control, name: "username" }) ?? "";
  const password = useWatch({ control, name: "password" }) ?? "";
  const debouncedUsername = useDebouncedValue(username.toLowerCase(), 500);
  const strength = passwordStrength(password);

  useEffect(() => {
    let cancelled = false;
    if (!USERNAME_PATTERN.test(debouncedUsername)) {
      setAvailability("idle");
      return;
    }
    setAvailability("checking");
    isUsernameAvailable(debouncedUsername)
      .then((available) => {
        if (!cancelled) setAvailability(available ? "available" : "taken");
      })
      .catch(() => {
        if (!cancelled) setAvailability("error");
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedUsername]);

  async function onSubmit(values: SignupValues) {
    setFormError(null);
    if (availability === "taken") {
      setFormError(t("auth.duplicateUsername"));
      return;
    }
    try {
      const result = await signUp({
        fullName: values.fullName,
        username: values.username,
        email: values.email,
        password: values.password,
      });
      if (result.needsVerification) {
        navigate(`/verify-email?email=${encodeURIComponent(values.email)}`, { replace: true });
      } else {
        navigate("/", { replace: true });
      }
    } catch (error) {
      const normalized = normalizeError(error);
      if (normalized.code === "duplicate") {
        setFormError(
          normalized.message === "username_taken"
            ? t("auth.duplicateUsername")
            : t("auth.duplicateEmail"),
        );
      } else if (normalized.code === "network") {
        setFormError(t("error.network"));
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
      setFormError(normalized.code === "network" ? t("error.network") : t("auth.googleUnavailable"));
      setGoogleLoading(false);
    }
  }

  const strengthLabels = [
    "",
    t("auth.passwordWeak"),
    t("auth.passwordFair"),
    t("auth.passwordGood"),
    t("auth.passwordStrong"),
  ];
  const strengthColors = ["bg-line", "bg-danger", "bg-amber-500", "bg-brand-600", "bg-brand-800"];

  return (
    <div className="animate-fade-in">
      <h1 className="text-[1.85rem] font-extrabold tracking-[-0.04em] text-brand-950">
        {t("auth.signUpTitle")}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">{t("auth.signUpSubtitle")}</p>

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
          label={t("auth.fullNameLabel")}
          autoComplete="name"
          placeholder={t("auth.fullNameLabel")}
          error={errors.fullName ? t(errors.fullName.message as Parameters<typeof t>[0]) : undefined}
          {...register("fullName")}
        />
        <Input
          label={t("auth.usernameLabel")}
          autoComplete="username"
          placeholder="wadaag_soomaali"
          leadingIcon={<span className="text-sm font-bold text-subtle">@</span>}
          hint={t("auth.usernameHint")}
          error={errors.username ? t(errors.username.message as Parameters<typeof t>[0]) : undefined}
          trailing={
            availability === "checking" ? (
              <Loader2 className="h-4 w-4 animate-spin text-subtle" />
            ) : availability === "available" ? (
              <Check className="h-4 w-4 text-brand-700" />
            ) : availability === "taken" ? (
              <X className="h-4 w-4 text-danger" />
            ) : null
          }
          {...register("username")}
        />
        {availability === "available" && (
          <p className="-mt-2 text-xs font-semibold text-brand-700">{t("auth.usernameAvailable")}</p>
        )}
        {availability === "taken" && (
          <p className="-mt-2 text-xs font-semibold text-danger">{t("auth.usernameTaken")}</p>
        )}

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
                    "h-1 flex-1 rounded-full transition-colors",
                    step <= strength ? strengthColors[strength] : "bg-line",
                  )}
                />
              ))}
            </div>
            <p className="mt-1 text-[0.6875rem] font-semibold text-muted">
              {t("auth.passwordStrength")}: {strengthLabels[strength] || t("auth.passwordWeak")}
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

        <label className="flex items-start gap-2.5 text-xs leading-relaxed text-muted">
          <input
            type="checkbox"
            {...register("acceptedTerms")}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-line-strong accent-[#0B5F59]"
          />
          <span>
            {t("auth.termsPrefix")}{" "}
            <Link to="/guidelines" className="font-bold text-brand-800 hover:underline">
              {t("auth.termsLink")}
            </Link>
            .
          </span>
        </label>
        {errors.acceptedTerms && (
          <p className="error-text">{t(errors.acceptedTerms.message as Parameters<typeof t>[0])}</p>
        )}

        <Button type="submit" fullWidth loading={isSubmitting} icon={<UserPlus className="h-4 w-4" />}>
          {isSubmitting ? t("auth.signingUp") : t("auth.signUp")}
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
        {t("auth.hasAccount")}{" "}
        <Link to="/login" className="font-extrabold text-brand-800 hover:underline">
          {t("auth.signIn")}
        </Link>
      </p>
    </div>
  );
}
