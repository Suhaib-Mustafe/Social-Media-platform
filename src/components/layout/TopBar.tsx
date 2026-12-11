import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bell,
  Bookmark,
  Check,
  Globe2,
  LogOut,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { useCreatePost } from "@/features/posts/CreatePostProvider";
import { useUnreadNotifications } from "@/hooks/useUnreadNotifications";
import { saveLanguagePreference } from "@/services/profiles.service";
import { normalizeError } from "@/lib/errors";
import { Brand } from "@/components/shared/Brand";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { SearchInput } from "@/components/ui/SearchInput";
import {
  Dropdown,
  DropdownDivider,
  DropdownItem,
} from "@/components/ui/Dropdown";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { cn } from "@/lib/cn";

export function TopBar() {
  const { profile, user, signOut, setProfile } = useAuth();
  const { t, language, setLanguage } = useI18n();
  const { toast } = useToast();
  const { open: openComposer } = useCreatePost();
  const navigate = useNavigate();
  const { count } = useUnreadNotifications(user?.id ?? null);
  const [query, setQuery] = useState("");
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await signOut();
      navigate("/login", { replace: true });
    } catch (error) {
      const normalized = normalizeError(error);
      toast({
        title: t("error.unknown"),
        description: t(`error.${normalized.code}` as Parameters<typeof t>[0]),
        variant: "error",
      });
      setLoggingOut(false);
    }
  }

  async function changeLanguage(next: "so" | "en") {
    setLanguage(next);
    if (user) {
      try {
        await saveLanguagePreference(user.id, next);
        if (profile) setProfile({ ...profile, language: next });
      } catch (error) {
        const normalized = normalizeError(error);
        toast({
          title: t("settings.saveFailed"),
          description: t(`error.${normalized.code}` as Parameters<typeof t>[0]),
          variant: "error",
        });
      }
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-cream/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-2 px-3 sm:px-5 lg:gap-5 lg:px-6">
        <Brand className="shrink-0" />

        <div className="mx-auto hidden w-full max-w-md flex-1 md:block">
          <form
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              const trimmed = query.trim();
              if (trimmed) navigate(`/search?q=${encodeURIComponent(trimmed)}`);
            }}
          >
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder={t("common.searchPlaceholder")}
              onSubmit={(value) => {
                if (value.trim()) navigate(`/search?q=${encodeURIComponent(value.trim())}`);
              }}
            />
          </form>
        </div>

        <div className="ml-auto flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={() => navigate("/search")}
            aria-label={t("a11y.search")}
            className="flex h-10 w-10 items-center justify-center rounded-full text-muted transition hover:bg-brand-950/5 hover:text-brand-950 md:hidden"
          >
            <Search className="h-[1.15rem] w-[1.15rem]" />
          </button>

          <Button
            onClick={() => openComposer()}
            icon={<Plus className="h-4 w-4" />}
            size="sm"
            className="hidden sm:inline-flex"
          >
            {t("nav.createPost")}
          </Button>

          <button
            type="button"
            onClick={() => openComposer()}
            aria-label={t("a11y.createPost")}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-800 text-white transition hover:bg-brand-950 sm:hidden"
          >
            <Plus className="h-5 w-5" />
          </button>

          <Link
            to="/notifications"
            aria-label={
              count > 0
                ? t("a11y.unreadNotifications", { count })
                : t("a11y.notifications")
            }
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-muted transition hover:bg-brand-950/5 hover:text-brand-950"
          >
            <Bell className="h-[1.15rem] w-[1.15rem]" />
            {count > 0 && (
              <span className="absolute right-1 top-1 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[0.5625rem] font-extrabold text-brand-950 ring-2 ring-cream">
                {count > 9 ? "9+" : count}
              </span>
            )}
          </Link>

          {profile && (
            <Dropdown
              align="right"
              label={t("a11y.userMenu")}
              trigger={({ toggle, open, menuId }) => (
                <button
                  type="button"
                  onClick={toggle}
                  aria-label={t("a11y.userMenu")}
                  aria-haspopup="menu"
                  aria-expanded={open}
                  aria-controls={open ? menuId : undefined}
                  className="ml-0.5 rounded-full ring-2 ring-transparent transition hover:ring-sage"
                >
                  <Avatar
                    src={profile.avatar_url}
                    name={profile.full_name}
                    username={profile.username}
                    size="sm"
                  />
                </button>
              )}
            >
              {(close) => (
                <>
                  <div className="px-3 py-2">
                    <p className="truncate text-sm font-extrabold text-brand-950">{profile.full_name}</p>
                    <p className="truncate text-xs text-muted">@{profile.username}</p>
                  </div>
                  <DropdownDivider />
                  <DropdownItem
                    icon={<UserRound className="h-4 w-4" />}
                    onSelect={() => {
                      close();
                      navigate(`/u/${profile.username}`);
                    }}
                  >
                    {t("nav.profile")}
                  </DropdownItem>
                  <DropdownItem
                    icon={<Bookmark className="h-4 w-4" />}
                    onSelect={() => {
                      close();
                      navigate("/saved");
                    }}
                  >
                    {t("nav.saved")}
                  </DropdownItem>
                  <DropdownItem
                    icon={<Settings className="h-4 w-4" />}
                    onSelect={() => {
                      close();
                      navigate("/settings");
                    }}
                  >
                    {t("nav.settings")}
                  </DropdownItem>
                  {profile.is_admin && (
                    <DropdownItem
                      icon={<ShieldCheck className="h-4 w-4" />}
                      onSelect={() => {
                        close();
                        navigate("/admin/reports");
                      }}
                    >
                      {t("nav.admin")}
                    </DropdownItem>
                  )}
                  <DropdownDivider />
                  <div className="px-3 py-1.5">
                    <p className="mb-1.5 flex items-center gap-1.5 text-[0.625rem] font-extrabold uppercase tracking-[0.12em] text-subtle">
                      <Globe2 className="h-3 w-3" />
                      {t("common.language")}
                    </p>
                    <div className="grid grid-cols-2 gap-1">
                      {(["so", "en"] as const).map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => void changeLanguage(code)}
                          className={cn(
                            "flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-bold transition",
                            language === code
                              ? "bg-sage-soft text-brand-800"
                              : "text-muted hover:bg-cream",
                          )}
                        >
                          {code === "so" ? t("common.somali") : t("common.english")}
                          {language === code && <Check className="h-3 w-3" />}
                        </button>
                      ))}
                    </div>
                  </div>
                  <DropdownDivider />
                  <DropdownItem
                    danger
                    icon={<LogOut className="h-4 w-4" />}
                    onSelect={() => {
                      close();
                      setLogoutOpen(true);
                    }}
                  >
                    {t("auth.logout")}
                  </DropdownItem>
                </>
              )}
            </Dropdown>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={handleLogout}
        loading={loggingOut}
        title={t("auth.logoutConfirm")}
        description={t("auth.logoutBody")}
        confirmLabel={t("auth.logout")}
      />
    </header>
  );
}
