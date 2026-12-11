import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { Spinner } from "@/components/ui/Spinner";
import { Button } from "@/components/ui/Button";
import { BrandMark } from "@/components/shared/Brand";

export function AuthCallbackPage() {
  const { t } = useI18n();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!loading && user) navigate("/", { replace: true });
  }, [user, loading, navigate]);

  useEffect(() => {
    if (loading) return;
    const timer = window.setTimeout(() => {
      if (!user) setFailed(true);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [loading, user]);

  if (failed) {
    return (
      <div className="animate-fade-in text-center">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-danger-soft text-danger">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-brand-950">
          {t("auth.callbackFailed")}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">{t("auth.callbackFailedBody")}</p>
        <Link to="/login" className="mt-6 inline-block">
          <Button icon={<ArrowLeft className="h-4 w-4" />}>{t("auth.backToLogin")}</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="animate-fade-in flex flex-col items-center text-center">
      <BrandMark className="mb-6 h-12 w-12" />
      <Spinner className="h-6 w-6" />
      <h1 className="mt-4 text-xl font-extrabold tracking-[-0.02em] text-brand-950">
        {t("auth.callbackTitle")}
      </h1>
      <p className="mt-1 text-sm text-muted">{t("auth.callbackBody")}</p>
    </div>
  );
}
