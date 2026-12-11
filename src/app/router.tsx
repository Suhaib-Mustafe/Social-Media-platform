import { Route, Routes } from "react-router-dom";
import { ProtectedRoute, GuestRoute } from "@/routes/guards";
import { AppShell } from "@/components/layout/AppShell";
import { AuthLayout } from "@/features/auth/AuthLayout";
import { LoginPage } from "@/features/auth/LoginPage";
import { SignupPage } from "@/features/auth/SignupPage";
import { ForgotPasswordPage } from "@/features/auth/ForgotPasswordPage";
import { ResetPasswordPage } from "@/features/auth/ResetPasswordPage";
import { VerifyEmailPage } from "@/features/auth/VerifyEmailPage";
import { AuthCallbackPage } from "@/features/auth/AuthCallbackPage";
import { ProfileSetupPage } from "@/features/auth/ProfileSetupPage";
import { GuidelinesPage } from "@/pages/GuidelinesPage";
import { HomeFeedPage } from "@/pages/HomeFeedPage";
import { ExplorePage } from "@/pages/ExplorePage";
import { SearchPage } from "@/pages/SearchPage";
import { PostDetailPage } from "@/pages/PostDetailPage";
import { ProfilePage } from "@/pages/ProfilePage";
import { CommunitiesPage } from "@/pages/CommunitiesPage";
import { CommunityDetailPage } from "@/pages/CommunityDetailPage";
import { NotificationsPage } from "@/pages/NotificationsPage";
import { SavedPage } from "@/pages/SavedPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { AdminReportsPage } from "@/pages/AdminReportsPage";
import { NotFoundPage } from "@/pages/NotFoundPage";

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AuthLayout />}>
        <Route path="/auth/callback" element={<AuthCallbackPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Route>
      </Route>

      <Route path="/guidelines" element={<GuidelinesPage />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/welcome" element={<ProfileSetupPage />} />
        <Route element={<AppShell />}>
          <Route index element={<HomeFeedPage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/post/:postId" element={<PostDetailPage />} />
          <Route path="/u/:username" element={<ProfilePage />} />
          <Route path="/communities" element={<CommunitiesPage />} />
          <Route path="/c/:slug" element={<CommunityDetailPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/saved" element={<SavedPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/admin/reports" element={<AdminReportsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
