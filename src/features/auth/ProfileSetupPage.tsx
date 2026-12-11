import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, UserRound } from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { usernameField } from "@/lib/validation";
import { normalizeError } from "@/lib/errors";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { BrandMark } from "@/components/shared/Brand";
import { FullPageLoader } from "@/components/ui/Spinner";

const setupSchema = z.object({
  fullName: z.string().trim().min(2, "validation.nameMin").max(80, "validation.nameMax"),
  username: usernameField,
});

type SetupValues = z.infer<typeof setupSchema>;

export function ProfileSetupPage() {
  const { t } = useI18n();
  const { user, profile, profileLoading, loading, completeProfile } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SetupValues>({
    resolver: zodResolver(setupSchema),
    defaultValues: {
      fullName: (user?.user_metadata?.full_name as string | undefined) ?? "",
      username: (user?.user_metadata?.username as string | undefined) ?? "",
    },
  });

  if (loading || (profileLoading && !profile)) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-cream">
        <FullPageLoader label={t("common.loading")} />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (profile) return <Navigate to="/" replace />;

  async function onSubmit(values: SetupValues) {
    setFormError(null);
    try {
      await completeProfile(values);
    } catch (error) {
      const normalized = normalizeError(error);
      setFormError(
        normalized.code === "duplicate" ? t("auth.duplicateUsername") : t(`error.${normalized.code}` as Parameters<typeof t>[0]),
      );
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-cream">
      <header className="flex h-16 items-center px-5 sm:px-8">
        <BrandMark className="h-9 w-9" />
        <span className="ml-2.5 text-lg font-extrabold tracking-[-0.045em] text-brand-950">
          wadaag<span className="text-brand-600">.</span>
        </span>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-md">
          <div className="surface p-6 sm:p-8">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-sage-soft text-brand-800">
              <UserRound className="h-5.5 w-5.5" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-brand-950">
              {t("auth.setupTitle")}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">{t("auth.setupBody")}</p>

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
                label={t("auth.fullNameLabel")}
                autoComplete="name"
                error={errors.fullName ? t(errors.fullName.message as Parameters<typeof t>[0]) : undefined}
                {...register("fullName")}
              />
              <Input
                label={t("auth.usernameLabel")}
                autoComplete="username"
                hint={t("auth.usernameHint")}
                leadingIcon={<span className="text-sm font-bold text-subtle">@</span>}
                error={errors.username ? t(errors.username.message as Parameters<typeof t>[0]) : undefined}
                {...register("username")}
              />
              <Button type="submit" fullWidth loading={isSubmitting}>
                {t("auth.completeSetup")}
              </Button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
