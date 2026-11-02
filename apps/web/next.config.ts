import type { NextConfig } from "next";
import { createVanillaExtractPlugin } from "@vanilla-extract/next-plugin";

const withVanillaExtract = createVanillaExtractPlugin({
  // Next 16 builds with Turbopack by default; the plugin only wires Turbopack when asked.
  unstable_turbopack: { mode: "auto" },
});

const organizationBaseDomain = process.env.WYATT_ORGANIZATION_BASE_DOMAIN;
const nextConfig: NextConfig = {
  distDir: process.env.WYATT_NEXT_DIST_DIR ?? ".next",
  cacheComponents: true,
  partialPrefetching: true,
  ...(organizationBaseDomain
    ? { allowedDevOrigins: [organizationBaseDomain, `*.${organizationBaseDomain}`] }
    : {}),
};

export default withVanillaExtract(nextConfig);
