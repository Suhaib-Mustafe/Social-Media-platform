import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, ExternalLink, Flag, ShieldAlert, ShieldCheck, XCircle } from "lucide-react";
import type { Report } from "@/types/models";
import type { ReportStatus } from "@/types/database";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useToast } from "@/components/ui/ToastProvider";
import { getReports, updateReportStatus } from "@/services/moderation.service";
import { normalizeError } from "@/lib/errors";
import { PageHeader } from "@/components/ui/PageHeader";
import { Tabs } from "@/components/ui/Tabs";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { ListSkeleton } from "@/components/ui/LoadingSkeleton";
import { RelativeTime } from "@/components/shared/RelativeTime";
import type { TranslationKey } from "@/i18n/translations";

type ReportFilter = "all" | ReportStatus;

const REASON_KEYS: Record<string, TranslationKey> = {
  spam: "report.spam",
  harassment: "report.harassment",
  hate_speech: "report.hateSpeech",
  violence: "report.violence",
  nudity: "report.nudity",
  misinformation: "report.misinformation",
  impersonation: "report.impersonation",
  other: "report.other",
};

const STATUS_META: Record<
  ReportStatus,
  { label: TranslationKey; tone: "warning" | "brand" | "accent" | "muted" }
> = {
  pending: { label: "moderation.pending", tone: "warning" },
  reviewing: { label: "moderation.reviewing", tone: "brand" },
  resolved: { label: "moderation.resolvedStatus", tone: "accent" },
  dismissed: { label: "moderation.dismissedStatus", tone: "muted" },
};

function TargetTypeLabel({ type }: { type: Report["target_type"] }) {
  const { t } = useI18n();
  const key: TranslationKey =
    type === "user"
      ? "moderation.targetUser"
      : type === "post"
        ? "moderation.targetPost"
        : type === "comment"
          ? "moderation.targetComment"
          : "moderation.targetCommunity";
  return <>{t(key)}</>;
}

export function AdminReportsPage() {
  const { profile } = useAuth();
  const { t } = useI18n();
  const { toast } = useToast();
  const [filter, setFilter] = useState<ReportFilter>("pending");
  const [busyId, setBusyId] = useState<string | null>(null);
  useDocumentTitle(t("moderation.title"));

  const reports = useAsyncData<Report[]>(
    () => (profile?.is_admin ? getReports(filter) : Promise.resolve([])),
    [filter, profile?.is_admin],
  );

  async function changeStatus(report: Report, status: ReportStatus) {
    if (!profile) return;
    setBusyId(report.id);
    try {
      await updateReportStatus(report.id, status, profile.id);
      reports.setData((current) =>
        (current ?? []).map((item) =>
          item.id === report.id ? { ...item, status, reviewed_at: new Date().toISOString() } : item,
        ),
      );
      toast({
        title:
          status === "resolved"
            ? t("moderation.resolved")
            : status === "dismissed"
              ? t("moderation.dismissed")
              : t("moderation.updated"),
        variant: "success",
      });
    } catch (error) {
      const normalized = normalizeError(error);
      toast({
        title: t("moderation.failed"),
        description: t(`error.${normalized.code}` as Parameters<typeof t>[0]),
        variant: "error",
      });
    } finally {
      setBusyId(null);
    }
  }

  if (!profile?.is_admin) {
    return (
      <div className="surface">
        <EmptyState
          icon={<ShieldAlert className="h-5 w-5" />}
          title={t("moderation.adminOnly")}
          description={t("moderation.adminOnlyBody")}
        />
      </div>
    );
  }

  const list = reports.data ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow={t("settings.admin")}
        title={t("moderation.title")}
        description={t("moderation.subtitle")}
        action={
          <Link to="/settings">
            <Button variant="secondary" size="sm">
              {t("settings.title")}
            </Button>
          </Link>
        }
      />

      <Tabs
        ariaLabel={t("moderation.title")}
        value={filter}
        onChange={setFilter}
        className="overflow-x-auto"
        items={[
          { value: "pending", label: t("moderation.filterPending") },
          { value: "reviewing", label: t("moderation.filterReviewing") },
          { value: "resolved", label: t("moderation.filterResolved") },
          { value: "dismissed", label: t("moderation.filterDismissed") },
          { value: "all", label: t("moderation.filterAll") },
        ]}
      />

      <p className="text-xs leading-relaxed text-muted">{t("moderation.sla")}</p>

      {reports.loading ? (
        <div className="surface p-4">
          <ListSkeleton rows={5} />
        </div>
      ) : reports.error ? (
        <ErrorState
          error={reports.error}
          onRetry={reports.reload}
          title={t("moderation.loadFailed")}
        />
      ) : list.length === 0 ? (
        <div className="surface">
          <EmptyState
            icon={<ShieldCheck className="h-5 w-5" />}
            title={t("moderation.empty")}
            description={t("moderation.emptyBody")}
          />
        </div>
      ) : (
        <div className="space-y-3">
          {list.map((report) => {
            const status = STATUS_META[report.status];
            const busy = busyId === report.id;

            return (
              <article key={report.id} className="surface p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={status.tone}>{t(status.label)}</Badge>
                      <Badge tone="muted">
                        <TargetTypeLabel type={report.target_type} />
                      </Badge>
                    </div>
                    <h2 className="mt-2 text-sm font-extrabold text-brand-950">
                      {t("moderation.reason")}:{" "}
                      <span className="font-bold text-brand-800">
                        {REASON_KEYS[report.reason] ? t(REASON_KEYS[report.reason]) : report.reason}
                      </span>
                    </h2>
                  </div>
                  <span className="text-[0.6875rem] font-semibold text-subtle">
                    <RelativeTime value={report.created_at} />
                  </span>
                </div>

                {report.reporter && (
                  <div className="mt-3 flex items-center gap-2 rounded-xl bg-cream/70 px-3 py-2">
                    <Avatar
                      src={report.reporter.avatar_url}
                      name={report.reporter.full_name}
                      username={report.reporter.username}
                      size="xs"
                    />
                    <p className="min-w-0 truncate text-xs text-muted">
                      <span className="font-bold text-brand-950">
                        {t("moderation.reporter")}:
                      </span>{" "}
                      <Link
                        to={`/u/${report.reporter.username}`}
                        className="font-semibold hover:underline"
                      >
                        {report.reporter.full_name}
                      </Link>
                    </p>
                  </div>
                )}

                {report.details && (
                  <div className="mt-3 rounded-xl border border-line px-3.5 py-2.5">
                    <p className="text-[0.6875rem] font-extrabold uppercase tracking-[0.1em] text-subtle">
                      {t("moderation.details")}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-brand-950">
                      {report.details}
                    </p>
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {report.target_type === "post" ? (
                    <Link
                      to={`/post/${report.target_id}`}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-paper px-3.5 text-xs font-bold text-brand-800 transition hover:border-line-strong hover:bg-cream"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      {t("moderation.openTarget")}
                    </Link>
                  ) : (
                    <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line px-3.5 text-[0.6875rem] font-semibold text-subtle">
                      <Flag className="h-3.5 w-3.5" />
                      {t("moderation.noTargetPreview")}
                    </span>
                  )}

                  <span className="ml-auto flex flex-wrap items-center gap-2">
                    {report.status !== "reviewing" && report.status !== "resolved" && report.status !== "dismissed" && (
                      <Button
                        size="sm"
                        variant="secondary"
                        loading={busy}
                        icon={<ShieldCheck className="h-3.5 w-3.5" />}
                        onClick={() => void changeStatus(report, "reviewing")}
                      >
                        {t("moderation.markReviewing")}
                      </Button>
                    )}
                    {report.status !== "resolved" && (
                      <Button
                        size="sm"
                        variant="soft"
                        loading={busy}
                        icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                        onClick={() => void changeStatus(report, "resolved")}
                      >
                        {t("moderation.resolve")}
                      </Button>
                    )}
                    {report.status !== "dismissed" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        loading={busy}
                        icon={<XCircle className="h-3.5 w-3.5" />}
                        onClick={() => void changeStatus(report, "dismissed")}
                      >
                        {t("moderation.dismiss")}
                      </Button>
                    )}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
