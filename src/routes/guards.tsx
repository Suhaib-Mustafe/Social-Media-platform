import type { ReactNode } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { FullPageLoader } from "@/components/ui/Spinner";
import { ErrorState } from "@/components/ui/ErrorState";
import { SupabaseConfigScreen } from "@/features/auth/SupabaseConfigScreen";

export function ProtectedRoute({ children }: { children?: ReactNode }) {
  const { configured, loading, user, profile, profileLoading, profileMissing, profileError, refreshProfile } = useAuth();
  const location = useLocation();
  const { t } = useI18n();

  if (!configured) return <SupabaseConfigScreen />;
  if (loading) return <FullPageLoader label={t("common.loading")} />;

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  if (profileLoading && !profile) return <FullPageLoader label={t("common.loading")} />;

  if (profileError) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <ErrorState error={profileError} onRetry={() => void refreshProfile()} />
      </div>
    );
  }

  if (profileMissing && location.pathname !== "/welcome") {
    return <Navigate to="/welcome" replace />;
  }

  return children ?? <Outlet />;
}

export function GuestRoute({ children }: { children?: ReactNode }) {
  const { configured, loading, user } = useAuth();
  const location = useLocation();
  const { t } = useI18n();

  if (!configured) return <SupabaseConfigScreen />;
  if (loading) return <FullPageLoader label={t("common.loading")} />;
  if (user) {
    const from = (location.state as { from?: string } | null)?.from;
    return <Navigate to={from && from !== "/login" ? from : "/"} replace />;
  }
  return children ?? <Outlet />;
}
