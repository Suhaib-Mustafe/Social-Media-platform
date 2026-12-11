import { supabase } from "@/lib/supabase/client";
import { AppError, normalizeError } from "@/lib/errors";
import type { ReportTargetType, ReportStatus, AccountRequestType } from "@/types/database";
import type { Report } from "@/types/models";
import { mapProfileSummary, type RawProfile } from "./mappers";

export async function submitReport(input: {
  reporterId: string;
  targetType: ReportTargetType;
  targetId: string;
  reason: string;
  details?: string;
}) {
  const { error } = await supabase.from("reports").insert({
    reporter_id: input.reporterId,
    target_type: input.targetType,
    target_id: input.targetId,
    reason: input.reason,
    details: input.details?.trim() || null,
  });
  if (error) throw normalizeError(error);
}

export async function getReports(status: ReportStatus | "all"): Promise<Report[]> {
  let query = supabase
    .from("reports")
    .select(
      "id, target_type, target_id, reason, details, status, created_at, reviewed_at, reporter:profiles!reports_reporter_id_fkey(id, username, full_name, avatar_url:profile_picture)",
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (status !== "all") query = query.eq("status", status);

  const { data, error } = await query;
  if (error) throw normalizeError(error);

  return ((data ?? []) as unknown as Array<{
    id: string;
    target_type: Report["target_type"];
    target_id: string;
    reason: string;
    details: string | null;
    status: ReportStatus;
    created_at: string;
    reviewed_at: string | null;
    reporter: RawProfile | null;
  }>).map((row) => ({
    id: row.id,
    target_type: row.target_type,
    target_id: row.target_id,
    reason: row.reason,
    details: row.details,
    status: row.status,
    created_at: row.created_at,
    reviewed_at: row.reviewed_at,
    reporter: row.reporter ? mapProfileSummary(row.reporter) : null,
  }));
}

export async function updateReportStatus(
  reportId: string,
  status: ReportStatus,
  reviewerId: string,
) {
  const { error } = await supabase
    .from("reports")
    .update({
      status,
      reviewer_id: reviewerId,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", reportId);
  if (error) throw normalizeError(error);
}

/**
 * The live project exposes `account_deletion_requests` but has no queue for
 * data export or account deactivation. Those actions fail explicitly instead
 * of writing to a table that does not exist.
 */
export async function createAccountRequest(meId: string, type: AccountRequestType) {
  if (type !== "delete") {
    throw new AppError(
      "schema_mismatch",
      "account_request_unsupported",
      "Only account deletion requests are supported by the live backend.",
    );
  }
  const { error } = await supabase.from("account_deletion_requests").insert({
    user_id: meId,
  });
  if (error) throw normalizeError(error);
}

export async function getPendingAccountRequest(meId: string, type: AccountRequestType) {
  if (type !== "delete") return false;
  const { data, error } = await supabase
    .from("account_deletion_requests")
    .select("id")
    .eq("user_id", meId)
    .limit(1)
    .maybeSingle();
  if (error) throw normalizeError(error);
  return Boolean(data);
}
