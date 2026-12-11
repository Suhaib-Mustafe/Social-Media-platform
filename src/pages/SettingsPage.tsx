import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  Check,
  Download,
  Globe2,
  KeyRound,
  LogOut,
  MonitorSmartphone,
  ShieldCheck,
  Trash2,
  UserX,
} from "lucide-react";
import type { AccountRequestType } from "@/types/database";
import type { BlockedUser, NotificationPreferences, Profile } from "@/types/models";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useToast } from "@/components/ui/ToastProvider";
import {
  getBlockedUsers,
  saveLanguagePreference,
  unblockUser,
  updateProfile,
} from "@/services/profiles.service";
import { signIn as verifySignIn, signOut as signOutRequest } from "@/services/auth.service";
import {
  getNotificationPreferences,
  saveNotificationPreferences,
} from "@/services/notifications.service";
import { createAccountRequest, getPendingAccountRequest } from "@/services/moderation.service";
import { uploadFile, MAX_IMAGE_BYTES } from "@/services/storage.service";
import { normalizeError } from "@/lib/errors";
import {
  changePasswordSchema,
  profileSchema,
  type ChangePasswordValues,
  type ProfileValues,
} from "@/lib/validation";
import { relativeTime } from "@/lib/format";
import { cn } from "@/lib/cn";
import { PageHeader } from "@/components/ui/PageHeader";
import { Tabs } from "@/components/ui/Tabs";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { Switch } from "@/components/ui/Switch";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { ListSkeleton } from "@/components/ui/LoadingSkeleton";
import { ImagePicker } from "@/components/shared/ImagePicker";
import { UserCard } from "@/components/shared/UserCard";

type SettingsTab =
  | "profile"
  | "privacy"
  | "language"
  | "security"
  | "sessions"
  | "blocked"
  | "notifications"
  | "data";

const TAB_VALUES: SettingsTab[] = [
  "profile",
  "privacy",
  "language",
  "security",
  "sessions",
  "blocked",
  "notifications",
  "data",
];

function isSettingsTab(value: string | null): value is SettingsTab {
  return Boolean(value && (TAB_VALUES as string[]).includes(value));
}

function SettingsCard({
  title,
  description,
  children,
  action,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="surface p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[0.9375rem] font-extrabold text-brand-950">{title}</h2>
          {description && <p className="mt-1 text-xs leading-relaxed text-muted">{description}</p>}
        </div>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function ProfileSettings({ profile }: { profile: Profile }) {
  const { t } = useI18n();
  const { setProfile } = useAuth();
  const { toast } = useToast();
  const [avatar, setAvatar] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const defaults = useMemo<ProfileValues>(
    () => ({
      fullName: profile.full_name,
      username: profile.username,
      bio: profile.bio ?? "",
      location: profile.location ?? "",
      website: profile.website ?? "",
      isPrivate: profile.is_private,
    }),
    [profile],
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: defaults,
  });

  useEffect(() => {
    reset(defaults);
  }, [defaults, reset]);

  async function onSubmit(values: ProfileValues) {
    setSaving(true);
    try {
      let avatarUrl: string | null | undefined;
      let coverUrl: string | null | undefined;

      if (avatar) {
        avatarUrl = (
          await uploadFile("avatars", profile.id, avatar, { maxBytes: MAX_IMAGE_BYTES })
        ).url;
      }
      if (cover) {
        coverUrl = (
          await uploadFile("covers", profile.id, cover, { maxBytes: MAX_IMAGE_BYTES })
        ).url;
      }

      const updated = await updateProfile(profile.id, {
        full_name: values.fullName,
        username: values.username,
        bio: values.bio?.trim() || null,
        location: values.location?.trim() || null,
        website: values.website?.trim() || null,
        is_private: values.isPrivate,
        ...(avatarUrl !== undefined ? { avatar_url: avatarUrl } : {}),
        ...(coverUrl !== undefined ? { cover_url: coverUrl } : {}),
      });

      setProfile(updated);
      setAvatar(null);
      setCover(null);
      toast({ title: t("settings.saved"), variant: "success" });
    } catch (error) {
      const normalized = normalizeError(error);
      toast({
        title: t("settings.saveFailed"),
        description:
          normalized.code === "duplicate"
            ? t("auth.duplicateUsername")
            : t(`error.${normalized.code}` as Parameters<typeof t>[0]),
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <SettingsCard title={t("settings.profileTitle")} description={t("settings.profileBody")}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-[6.5rem_minmax(0,1fr)]">
          <ImagePicker
            file={avatar}
            onChange={setAvatar}
            currentUrl={profile.avatar_url}
            label={t("profile.avatar")}
          />
          <div className="space-y-4">
            <ImagePicker
              file={cover}
              onChange={setCover}
              currentUrl={profile.cover_url}
              label={t("profile.cover")}
              aspect="cover"
            />
            <p className="hint">{t("profile.uploadHint")}</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t("auth.fullNameLabel")}
            autoComplete="name"
            error={errors.fullName ? t(errors.fullName.message as Parameters<typeof t>[0]) : undefined}
            {...register("fullName")}
          />
          <Input
            label={t("auth.usernameLabel")}
            autoComplete="username"
            leadingIcon={<span className="text-sm font-bold text-subtle">@</span>}
            error={errors.username ? t(errors.username.message as Parameters<typeof t>[0]) : undefined}
            {...register("username")}
          />
        </div>

        <Textarea
          label={t("profile.bio")}
          rows={3}
          maxLength={160}
          error={errors.bio ? t(errors.bio.message as Parameters<typeof t>[0]) : undefined}
          {...register("bio")}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t("profile.location")}
            autoComplete="address-level2"
            error={errors.location ? t(errors.location.message as Parameters<typeof t>[0]) : undefined}
            {...register("location")}
          />
          <Input
            label={t("profile.website")}
            inputMode="url"
            placeholder="https://"
            error={errors.website ? t(errors.website.message as Parameters<typeof t>[0]) : undefined}
            {...register("website")}
          />
        </div>

        <div className="flex justify-end">
          <Button type="submit" loading={isSubmitting || saving}>
            {isSubmitting || saving ? t("common.saving") : t("common.save")}
          </Button>
        </div>
      </form>
    </SettingsCard>
  );
}

function PrivacySettings({ profile }: { profile: Profile }) {
  const { t } = useI18n();
  const { setProfile } = useAuth();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);

  async function togglePrivate(next: boolean) {
    setSaving(true);
    try {
      const updated = await updateProfile(profile.id, {
        full_name: profile.full_name,
        username: profile.username,
        bio: profile.bio,
        location: profile.location,
        website: profile.website,
        is_private: next,
      });
      setProfile(updated);
      toast({ title: t("settings.saved"), variant: "success" });
    } catch (error) {
      const normalized = normalizeError(error);
      toast({
        title: t("settings.saveFailed"),
        description: t(`error.${normalized.code}` as Parameters<typeof t>[0]),
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <SettingsCard title={t("settings.privacyTitle")} description={t("settings.privacyBody")}>
      <Switch
        checked={profile.is_private}
        onChange={(next) => void togglePrivate(next)}
        disabled={saving}
        label={t("settings.privateAccount")}
        description={t("settings.privateAccountHint")}
      />
    </SettingsCard>
  );
}

function LanguageSettings({ profile }: { profile: Profile }) {
  const { t, language, setLanguage } = useI18n();
  const { setProfile } = useAuth();
  const { toast } = useToast();
  const [saving, setSaving] = useState<"so" | "en" | null>(null);

  async function choose(next: "so" | "en") {
    if (next === language) return;
    setSaving(next);
    try {
      setLanguage(next);
      await saveLanguagePreference(profile.id, next);
      setProfile({ ...profile, language: next });
      toast({ title: t("settings.languageSaved"), variant: "success" });
    } catch (error) {
      const normalized = normalizeError(error);
      toast({
        title: t("settings.saveFailed"),
        description: t(`error.${normalized.code}` as Parameters<typeof t>[0]),
        variant: "error",
      });
      setLanguage(language);
    } finally {
      setSaving(null);
    }
  }

  return (
    <SettingsCard title={t("settings.languageTitle")} description={t("settings.languageBody")}>
      <div className="grid gap-2 sm:grid-cols-2">
        {(
          [
            { code: "so" as const, label: t("common.somali"), sample: "WADAAG — Wadaag wax muhiim ah" },
            { code: "en" as const, label: t("common.english"), sample: "WADAAG — Share what matters" },
          ] as const
        ).map((option) => {
          const active = language === option.code;
          return (
            <button
              key={option.code}
              type="button"
              onClick={() => void choose(option.code)}
              disabled={saving !== null}
              className={cn(
                "flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-left transition disabled:opacity-60",
                active
                  ? "border-brand-800 bg-sage-soft/60 ring-1 ring-brand-800"
                  : "border-line bg-paper hover:border-line-strong",
              )}
            >
              <span>
                <span className="flex items-center gap-1.5 text-sm font-extrabold text-brand-950">
                  <Globe2 className="h-4 w-4 text-brand-700" />
                  {option.label}
                </span>
                <span className="mt-1 block text-[0.6875rem] text-muted">{option.sample}</span>
              </span>
              {active && <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-800" />}
            </button>
          );
        })}
      </div>
    </SettingsCard>
  );
}

function SecuritySettings() {
  const { t } = useI18n();
  const { session, updatePassword } = useAuth();
  const { toast } = useToast();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", password: "", confirmPassword: "" },
  });

  async function onSubmit(values: ChangePasswordValues) {
    setFormError(null);
    const email = session?.user.email;
    if (!email) {
      setFormError(t("error.unauthorized"));
      return;
    }
    try {
      await verifySignIn(email, values.currentPassword);
      await updatePassword(values.password);
      reset();
      toast({ title: t("settings.passwordUpdated"), variant: "success" });
    } catch (error) {
      const normalized = normalizeError(error);
      setFormError(
        normalized.code === "invalid_credentials"
          ? t("auth.wrongPassword")
          : t(`error.${normalized.code}` as Parameters<typeof t>[0]),
      );
    }
  }

  return (
    <SettingsCard title={t("settings.securityTitle")} description={t("settings.securityBody")}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {formError && (
          <div role="alert" className="rounded-xl bg-danger-soft px-3.5 py-3 text-xs font-semibold text-danger">
            {formError}
          </div>
        )}

        <Input
          type="password"
          label={t("auth.currentPassword")}
          autoComplete="current-password"
          leadingIcon={<KeyRound className="h-4 w-4" />}
          error={
            errors.currentPassword
              ? t(errors.currentPassword.message as Parameters<typeof t>[0])
              : undefined
          }
          {...register("currentPassword")}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            type="password"
            label={t("auth.newPassword")}
            autoComplete="new-password"
            error={errors.password ? t(errors.password.message as Parameters<typeof t>[0]) : undefined}
            {...register("password")}
          />
          <Input
            type="password"
            label={t("auth.confirmPasswordLabel")}
            autoComplete="new-password"
            error={
              errors.confirmPassword
                ? t(errors.confirmPassword.message as Parameters<typeof t>[0])
                : undefined
            }
            {...register("confirmPassword")}
          />
        </div>

        <div className="flex justify-end">
          <Button type="submit" loading={isSubmitting} icon={<KeyRound className="h-4 w-4" />}>
            {t("settings.updatePassword")}
          </Button>
        </div>
      </form>
    </SettingsCard>
  );
}

function SessionsSettings() {
  const { t, language } = useI18n();
  const { session, signOut } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [confirmOthers, setConfirmOthers] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [busy, setBusy] = useState<"others" | "current" | null>(null);

  async function signOutOthers() {
    setBusy("others");
    try {
      await signOutRequest("others");
      setConfirmOthers(false);
      toast({ title: t("settings.othersSignedOut"), variant: "success" });
    } catch (error) {
      const normalized = normalizeError(error);
      toast({
        title: t("settings.sessionsFailed"),
        description: t(`error.${normalized.code}` as Parameters<typeof t>[0]),
        variant: "error",
      });
    } finally {
      setBusy(null);
    }
  }

  async function signOutCurrent() {
    setBusy("current");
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
      setBusy(null);
    }
  }

  const lastSignIn = session?.user.last_sign_in_at;

  return (
    <SettingsCard title={t("settings.sessionsTitle")} description={t("settings.sessionsBody")}>
      <div className="rounded-xl border border-line px-4 py-3">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sage-soft text-brand-800">
            <MonitorSmartphone className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-extrabold text-brand-950">{t("settings.currentSession")}</p>
            <p className="mt-0.5 truncate text-xs text-muted">{session?.user.email}</p>
            <p className="mt-1 text-[0.6875rem] text-subtle">
              {t("settings.thisDevice")}
              {lastSignIn
                ? ` · ${t("settings.lastActive", { time: relativeTime(lastSignIn, language) })}`
                : ""}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="sm"
          loading={busy === "others"}
          onClick={() => setConfirmOthers(true)}
          icon={<ShieldCheck className="h-4 w-4" />}
        >
          {t("settings.signOutOthers")}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setConfirmSignOut(true)}
          icon={<LogOut className="h-4 w-4" />}
        >
          {t("settings.signOut")}
        </Button>
      </div>

      <ConfirmDialog
        open={confirmOthers}
        onClose={() => setConfirmOthers(false)}
        onConfirm={signOutOthers}
        loading={busy === "others"}
        title={t("settings.signOutOthers")}
        description={t("settings.signOutOthersBody")}
        confirmLabel={t("settings.signOutOthers")}
      />
      <ConfirmDialog
        open={confirmSignOut}
        onClose={() => setConfirmSignOut(false)}
        onConfirm={signOutCurrent}
        loading={busy === "current"}
        title={t("settings.signOut")}
        description={t("settings.signOutConfirm")}
        confirmLabel={t("settings.signOut")}
      />
    </SettingsCard>
  );
}

function BlockedSettings({ profile }: { profile: Profile }) {
  const { t } = useI18n();
  const { toast } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);
  const blocked = useAsyncData<BlockedUser[]>(
    () => getBlockedUsers(profile.id),
    [profile.id],
  );

  async function unblock(userId: string) {
    setBusyId(userId);
    try {
      await unblockUser(profile.id, userId);
      blocked.setData((current) => (current ?? []).filter((item) => item.blocked_id !== userId));
      toast({ title: t("settings.unblocked"), variant: "success" });
    } catch (error) {
      const normalized = normalizeError(error);
      toast({
        title: t("settings.blocklistFailed"),
        description: t(`error.${normalized.code}` as Parameters<typeof t>[0]),
        variant: "error",
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <SettingsCard title={t("settings.blockedTitle")} description={t("settings.blockedBody")}>
      {blocked.loading ? (
        <ListSkeleton rows={3} />
      ) : blocked.error ? (
        <ErrorState compact error={blocked.error} onRetry={blocked.reload} />
      ) : !blocked.data || blocked.data.length === 0 ? (
        <EmptyState
          compact
          icon={<UserX className="h-5 w-5" />}
          title={t("settings.noBlocked")}
          description={t("settings.noBlockedBody")}
        />
      ) : (
        <div className="divide-y divide-line/70">
          {blocked.data.map((entry) => (
            <UserCard
              key={entry.blocked_id}
              user={entry.user}
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  loading={busyId === entry.blocked_id}
                  onClick={() => void unblock(entry.blocked_id)}
                >
                  {t("settings.unblock")}
                </Button>
              }
            />
          ))}
        </div>
      )}
    </SettingsCard>
  );
}

function NotificationSettings({ profile }: { profile: Profile }) {
  const { t } = useI18n();
  const { toast } = useToast();
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [saving, setSaving] = useState(false);

  const loaded = useAsyncData<NotificationPreferences>(
    () => getNotificationPreferences(profile.id),
    [profile.id],
  );

  useEffect(() => {
    if (loaded.data) setPreferences(loaded.data);
  }, [loaded.data]);

  function patch(key: keyof NotificationPreferences, value: boolean) {
    setPreferences((current) => (current ? { ...current, [key]: value } : current));
  }

  async function save() {
    if (!preferences) return;
    setSaving(true);
    try {
      await saveNotificationPreferences(profile.id, preferences);
      toast({ title: t("notifications.preferencesSaved"), variant: "success" });
    } catch (error) {
      const normalized = normalizeError(error);
      toast({
        title: t("notifications.preferencesFailed"),
        description: t(`error.${normalized.code}` as Parameters<typeof t>[0]),
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  const items: Array<{ key: keyof NotificationPreferences; label: string }> = [
    { key: "follows", label: t("notifications.followsPref") },
    { key: "likes", label: t("notifications.likesPref") },
    { key: "comments", label: t("notifications.commentsPref") },
    { key: "mentions", label: t("notifications.mentionsPref") },
    { key: "communities", label: t("notifications.communitiesPref") },
    { key: "follow_requests", label: t("notifications.followRequestsPref") },
  ];

  return (
    <SettingsCard title={t("settings.notificationsTitle")} description={t("settings.notificationsBody")}>
      {loaded.loading ? (
        <ListSkeleton rows={4} />
      ) : loaded.error ? (
        <ErrorState compact error={loaded.error} onRetry={loaded.reload} />
      ) : !preferences ? (
        <ListSkeleton rows={4} />
      ) : (
        <>
          <div className="space-y-4">
            {items.map((item) => (
              <Switch
                key={item.key}
                checked={preferences[item.key]}
                onChange={(value) => patch(item.key, value)}
                label={item.label}
              />
            ))}
          </div>
          <div className="mt-5 flex items-center justify-between gap-2 border-t border-line pt-4">
            <Link to="/notifications" className="text-xs font-bold text-brand-700 hover:underline">
              {t("notifications.title")}
            </Link>
            <Button size="sm" loading={saving} onClick={save}>
              {t("common.save")}
            </Button>
          </div>
        </>
      )}
    </SettingsCard>
  );
}

function DataSettings({ profile }: { profile: Profile }) {
  const { t } = useI18n();
  const { toast } = useToast();
  const [requestType, setRequestType] = useState<AccountRequestType | null>(null);
  const [sending, setSending] = useState(false);

  async function submitRequest(type: AccountRequestType) {
    setSending(true);
    try {
      const pending = await getPendingAccountRequest(profile.id, type);
      if (pending) {
        toast({ title: t("settings.requestPending"), variant: "warning" });
        setRequestType(null);
        return;
      }
      await createAccountRequest(profile.id, type);
      const message =
        type === "export"
          ? t("settings.exportRequested")
          : type === "deactivate"
            ? t("settings.deactivateRequested")
            : t("settings.deleteRequested");
      toast({ title: message, variant: "success" });
      setRequestType(null);
    } catch (error) {
      const normalized = normalizeError(error);
      toast({
        title: t("settings.requestFailed"),
        description:
          normalized.code === "duplicate"
            ? t("settings.requestPending")
            : t(`error.${normalized.code}` as Parameters<typeof t>[0]),
        variant: "error",
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-4">
      <SettingsCard
        title={t("settings.exportTitle")}
        description={t("settings.exportBody")}
        action={
          <Button
            variant="secondary"
            size="sm"
            icon={<Download className="h-4 w-4" />}
            onClick={() => setRequestType("export")}
          >
            {t("settings.requestExport")}
          </Button>
        }
      >
        <p className="text-xs leading-relaxed text-muted">{t("settings.accountRequestsNote")}</p>
      </SettingsCard>

      <SettingsCard
        title={t("settings.deactivateTitle")}
        description={t("settings.deactivateBody")}
        action={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setRequestType("deactivate")}
            icon={<AlertTriangle className="h-4 w-4" />}
          >
            {t("settings.deactivate")}
          </Button>
        }
      >
        <p className="text-xs leading-relaxed text-muted">{t("settings.accountRequestsNote")}</p>
      </SettingsCard>

      <SettingsCard
        title={t("settings.deleteTitle")}
        description={t("settings.deleteBody")}
        action={
          <Button
            variant="danger"
            size="sm"
            onClick={() => setRequestType("delete")}
            icon={<Trash2 className="h-4 w-4" />}
          >
            {t("settings.delete")}
          </Button>
        }
      >
        <p className="text-xs leading-relaxed text-muted">{t("settings.accountRequestsNote")}</p>
      </SettingsCard>

      <ConfirmDialog
        open={Boolean(requestType)}
        onClose={() => setRequestType(null)}
        onConfirm={() => (requestType ? submitRequest(requestType) : Promise.resolve())}
        loading={sending}
        destructive={requestType === "delete"}
        title={
          requestType === "delete"
            ? t("settings.deleteTitle")
            : requestType === "deactivate"
              ? t("settings.deactivateTitle")
              : t("settings.exportTitle")
        }
        description={
          requestType === "delete"
            ? t("settings.deleteConfirm")
            : requestType === "deactivate"
              ? t("settings.deactivateConfirm")
              : t("settings.exportBody")
        }
        confirmLabel={
          requestType === "delete"
            ? t("settings.delete")
            : requestType === "deactivate"
              ? t("settings.deactivate")
              : t("settings.requestExport")
        }
      />
    </div>
  );
}

export function SettingsPage() {
  const { profile } = useAuth();
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const tabParam = params.get("tab");
  const tab: SettingsTab = isSettingsTab(tabParam) ? tabParam : "profile";
  useDocumentTitle(t("settings.title"));

  if (!profile) return null;

  function changeTab(next: SettingsTab) {
    const nextParams = new URLSearchParams(params);
    nextParams.set("tab", next);
    setParams(nextParams, { replace: true });
  }

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow={t("settings.account")}
        title={t("settings.title")}
        description={t("settings.subtitle")}
      />

      <Tabs
        ariaLabel={t("settings.title")}
        value={tab}
        onChange={changeTab}
        className="overflow-x-auto"
        items={[
          { value: "profile", label: t("settings.tabProfile") },
          { value: "privacy", label: t("settings.tabPrivacy") },
          { value: "language", label: t("settings.tabLanguage") },
          { value: "security", label: t("settings.tabSecurity") },
          { value: "sessions", label: t("settings.tabSessions") },
          { value: "blocked", label: t("settings.tabBlocked") },
          { value: "notifications", label: t("settings.tabNotifications") },
          { value: "data", label: t("settings.tabData") },
        ]}
      />

      {tab === "profile" && <ProfileSettings profile={profile} />}
      {tab === "privacy" && <PrivacySettings profile={profile} />}
      {tab === "language" && <LanguageSettings profile={profile} />}
      {tab === "security" && <SecuritySettings />}
      {tab === "sessions" && <SessionsSettings />}
      {tab === "blocked" && <BlockedSettings profile={profile} />}
      {tab === "notifications" && <NotificationSettings profile={profile} />}
      {tab === "data" && <DataSettings profile={profile} />}

      {profile.is_admin && (
        <SettingsCard title={t("settings.admin")} description={t("settings.adminBody")}>
          <Link to="/admin/reports">
            <Button variant="secondary" size="sm" icon={<ShieldCheck className="h-4 w-4" />}>
              {t("settings.openAdmin")}
            </Button>
          </Link>
        </SettingsCard>
      )}
    </div>
  );
}
