// Resolves the active organization theme. Static for now (the example organization);
// swap for a per-request lookup (host, cookie or session) once the admin API exists.
import { compileOrganization, organizationCss, type OrganizationThemeJson } from "@wyatt/ui";
import harborPine from "@wyatt/ui/theme/organizations/harbor-pine.json";

const active = harborPine as OrganizationThemeJson;
export const organization = compileOrganization(active);
if (!organization.ok) throw new Error(`Organization theme ${active.organizationId} failed contrast checks`);

export const organizationStyle = organizationCss(organization);
export const organizationAssets = active.assets;
