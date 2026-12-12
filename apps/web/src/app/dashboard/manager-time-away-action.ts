"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { getVerifiedWorkspaceDashboardContext } from "@/server/workspace-dashboard-context";
import { getWyatt } from "@/server/wyatt";

export type ApprovalState = "ready" | "approved" | "unavailable";

export async function approveAssignedTimeAway(_previous: ApprovalState, formData: FormData): Promise<ApprovalState> {
  const context = await getVerifiedWorkspaceDashboardContext(await headers());
  const requestId = formData.get("requestId");
  if (!context?.principal.permissions.includes("timekeeping.time_away.assigned.decide") ||
      typeof requestId !== "string") return "unavailable";

  const result = await getWyatt().modules.timekeeping.decideAssignedTimeAwayRequest(context, { requestId, decision: "approved" });
  refresh();
  return result.ok ? "approved" : "unavailable";
}
