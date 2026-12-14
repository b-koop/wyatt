import "server-only";
import { cookies } from "next/headers";

export const TEST_ACCOUNT_COOKIE = "wyatt-test-account";

export const testAccounts = [
  { id: "workspace-admin", role: "Workspace administrator", email: "workspace-admin@wyatt.test" },
  { id: "hr-admin", role: "HR administrator", email: "hr-admin@wyatt.test" },
  { id: "line-manager", role: "Line manager", email: "line-manager@wyatt.test" },
  { id: "employee", role: "Employee", email: "employee@wyatt.test" },
  { id: "contractor", role: "Contractor", email: "contractor@wyatt.test" },
] as const;

export function testSignInEnabled(host: string | null) {
  return process.env.NODE_ENV === "development"
    && process.env.WYATT_E2E_TEST_ACCOUNTS === "true"
    && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host ?? "");
}

export async function getTestAccount(host: string | null) {
  if (!testSignInEnabled(host)) return undefined;
  const accountId = (await cookies()).get(TEST_ACCOUNT_COOKIE)?.value;
  return testAccounts.find(({ id }) => id === accountId);
}
