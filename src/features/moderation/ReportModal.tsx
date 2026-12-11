import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Flag } from "lucide-react";
import type { ReportTargetType } from "@/types/database";
import { REPORT_REASONS, reportSchema, type ReportValues } from "@/lib/validation";
import { submitReport } from "@/services/moderation.service";
import { normalizeError } from "@/lib/errors";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Input";
import { cn } from "@/lib/cn";

const REASON_KEYS = {
  spam: "report.spam",
  harassment: "report.harassment",
  hate_speech: "report.hateSpeech",
  violence: "report.violence",
  nudity: "report.nudity",
  misinformation: "report.misinformation",
  impersonation: "report.impersonation",
  other: "report.other",
} as const;

interface ReportModalProps {
  open: boolean;
  onClose: () => void;
  targetType: ReportTargetType;
  targetId: string;
  targetName: string;
  title?: string;
}

export function ReportModal({
  open,
  onClose,
  targetType,
  targetId,
  targetName,
  title,
}: ReportModalProps) {
  const { user } = useAuth();
  const { t } = useI18n();
  const { toast } = useToast();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<ReportValues>({
    resolver: zodResolver(reportSchema),
    defaultValues: { reason: undefined, details: "" },
  });

  const selected = watch("reason");

  async function onSubmit(values: ReportValues) {
    if (!user) {
      toast({ title: t("report.loginToReport"), variant: "warning" });
      return;
    }
    setSubmitting(true);
    try {
      await submitReport({
        reporterId: user.id,
        targetType,
        targetId,
        reason: values.reason,
        details: values.details,
      });
      toast({
        title: t("report.submitted"),
        description: t("report.submittedBody"),
        variant: "success",
      });
      reset();
      onClose();
    } catch (error) {
      const normalized = normalizeError(error);
      toast({
        title: t("report.failed"),
        description: t(`error.${normalized.code}` as Parameters<typeof t>[0]),
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!submitting) onClose();
      }}
      title={title ?? t("report.title")}
      description={t("report.subtitle")}
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={submitting} fullWidth>
            {t("common.cancel")}
          </Button>
          <Button
            variant="danger"
            onClick={handleSubmit(onSubmit)}
            loading={submitting}
            fullWidth
            icon={<Flag className="h-4 w-4" />}
          >
            {submitting ? t("report.submitting") : t("report.submit")}
          </Button>
        </div>
      }
    >
      <div className="mb-4 rounded-lg bg-cream px-3 py-2 text-xs font-semibold text-muted">
        {targetName}
      </div>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <fieldset>
          <legend className="label">{t("report.reason")}</legend>
          <div className="mt-1 grid gap-1.5">
            {REPORT_REASONS.map((reason) => (
              <label
                key={reason}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-[0.8125rem] font-semibold transition",
                  selected === reason
                    ? "border-brand-800 bg-sage-soft text-brand-950"
                    : "border-line bg-paper text-muted hover:border-line-strong hover:bg-cream/60",
                )}
              >
                <input
                  type="radio"
                  value={reason}
                  {...register("reason")}
                  className="h-4 w-4 accent-[#0B5F59]"
                />
                {t(REASON_KEYS[reason])}
              </label>
            ))}
          </div>
          {errors.reason && <p className="error-text">{t(errors.reason.message as Parameters<typeof t>[0])}</p>}
        </fieldset>
        <Textarea
          label={t("report.details")}
          optionalLabel={t("common.optional")}
          placeholder={t("report.detailsPlaceholder")}
          error={errors.details ? t(errors.details.message as Parameters<typeof t>[0]) : undefined}
          maxLength={500}
          rows={3}
          {...register("details")}
        />
      </form>
    </Modal>
  );
}
