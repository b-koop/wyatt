export const roleOptions = [
  { id: "employee", label: "Employee" },
  { id: "hr-reviewer", label: "HR reviewer" },
  { id: "line-manager", label: "Line manager" },
  { id: "equipment-reviewer", label: "Equipment reviewer" },
] as const;

export const roleSetupPath = "/settings/workspace-roles";

export const roleFeedback = {
  granted: { type: "success", text: "Role granted." },
  revoked: { type: "success", text: "Role revoked." },
  invalid: { type: "error", text: "Enter a linked account ID and select an available role." },
  denied: { type: "error", text: "You do not have permission to change workspace roles." },
  unavailable: { type: "error", text: "This role could not be updated. Check the linked account and its current assignment." },
} as const;
