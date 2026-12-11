import type { ReactNode } from "react";
import { I18nProvider } from "@/i18n/I18nProvider";
import { ToastProvider } from "@/components/ui/ToastProvider";
import { ToastViewport } from "@/components/ui/ToastViewport";
import { AuthProvider } from "@/features/auth/AuthProvider";
import { CreatePostProvider } from "@/features/posts/CreatePostProvider";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <I18nProvider>
      <ToastProvider>
        <AuthProvider>
          <CreatePostProvider>{children}</CreatePostProvider>
        </AuthProvider>
        <ToastViewport />
      </ToastProvider>
    </I18nProvider>
  );
}
