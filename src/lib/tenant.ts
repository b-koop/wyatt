// Resolves the active tenant theme. Static for now (the example tenant);
// swap for a per-request lookup (host, cookie or session) once the admin API exists.
import { compileTenant, tenantCss, type TenantThemeJson } from "@theme/tenant";
import harborPine from "@theme/tenants/harbor-pine.json";

const active = harborPine as TenantThemeJson;
export const tenant = compileTenant(active);
if (!tenant.ok) throw new Error(`Tenant theme ${active.tenantId} failed contrast checks`);

export const tenantStyle = tenantCss(tenant);
export const tenantAssets = active.assets;
