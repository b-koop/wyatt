"use server";

import { redirect } from "next/navigation";
import { getWyatt } from "@/server/wyatt";
import { getRoleSetupContext } from "./role-context";
import { roleFeedback, roleOptions, roleSetupPath } from "./role-copy";

function showFeedback(status: keyof typeof roleFeedback): never {
  redirect(`${roleSetupPath}?status=${status}`);
}

async function changeRole(formData: FormData, operation: "grantWorkspaceRole" | "revokeWorkspaceRole") {
  const setup = await getRoleSetupContext();
  if (setup.kind !== "ready") showFeedback("denied");

  const accountId = formData.get("targetPrincipalId");
  const role = roleOptions.find(({ id }) => id === formData.get("roleId"));
  if (typeof accountId !== "string" || !accountId.trim() || !role) showFeedback("invalid");

  const result = await getWyatt().modules.access[operation](setup.context, {
    targetPrincipalId: accountId.trim(),
    roleId: role.id,
  });
  if (!result.ok) {
    if (result.error.code === "invalid_input") showFeedback("invalid");
    if (result.error.code === "forbidden" || result.error.code === "unauthenticated") showFeedback("denied");
    showFeedback("unavailable");
  }
  showFeedback(operation === "grantWorkspaceRole" ? "granted" : "revoked");
}

export async function grantRole(formData: FormData) {
  await changeRole(formData, "grantWorkspaceRole");
}

export async function revokeRole(formData: FormData) {
  await changeRole(formData, "revokeWorkspaceRole");
}
