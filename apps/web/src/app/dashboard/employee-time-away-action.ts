"use server";

import { randomUUID } from "node:crypto";
import { refresh } from "next/cache";
import { headers } from "next/headers";
import { getVerifiedWorkspaceDashboardContext } from "@/server/workspace-dashboard-context";
import { getWyatt } from "@/server/wyatt";

export type TimeAwayFormState =
  | { requestKey: string; status: "ready" | "submitted" }
  | { requestKey: string; status: "error"; message: string };

const requestKeyFormat = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function submitDashboardTimeAway(
  previous: TimeAwayFormState,
  formData: FormData,
): Promise<TimeAwayFormState> {
  // Preserve the form's key on a failed or uncertain submission.
  const requestKey = previous?.requestKey;
  if (typeof requestKey !== "string" || !requestKeyFormat.test(requestKey)) {
    return { requestKey: randomUUID(), status: "error", message: "Request form expired. Enter your dates again." };
  }
  const error = (message: string): TimeAwayFormState => ({ requestKey, status: "error", message });

  const context = await getVerifiedWorkspaceDashboardContext(await headers());
  if (!context?.principal.permissions.includes("timekeeping.time_away.submit.own")) {
    return error("You do not have permission to request time off in this workspace.");
  }

  const policy = formData.get("policy");
  const startDate = formData.get("startDate");
  const endDate = formData.get("endDate");
  if (typeof policy !== "string" || !policy.trim() ||
      typeof startDate !== "string" || !startDate ||
      typeof endDate !== "string" || !endDate) {
    return error("Select a policy and enter both dates.");
  }

  const policyReference = policy.trim();
  const requestReference = `dashboard-${requestKey.toLowerCase()}`;
  const { timekeeping } = getWyatt().modules;
  const result = await timekeeping.submitTimeAwayRequest(context, { policyReference, startDate, endDate, requestReference });
  if (!result.ok) {
    if (result.error.code === "invalid_input") {
      return error("Enter a valid date range with the end date on or after the start date.");
    }
    if (result.error.code !== "conflict") {
      return error("Wyatt could not submit your time-off request.");
    }
    // The request reference is unique per employee and workspace. A retry
    // after a lost response succeeds only when that employee's saved record
    // matches the submitted policy and dates.
    const existing = await timekeeping.listOwnTimeAwayRequests(context, {});
    const matches = existing.ok && existing.value.some((request) =>
      request.requestReference === requestReference &&
      request.policyReference === policyReference &&
      request.startDate === startDate &&
      request.endDate === endDate);
    if (!matches) return error("Wyatt could not submit this request. Check the selected policy and your request history.");
  }

  refresh();
  return { requestKey: randomUUID(), status: "submitted" };
}
