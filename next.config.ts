import type { NextConfig } from "next";
import { createVanillaExtractPlugin } from "@vanilla-extract/next-plugin";

const withVanillaExtract = createVanillaExtractPlugin({
  // Next 16 builds with Turbopack by default; the plugin only wires Turbopack when asked.
  unstable_turbopack: { mode: "auto" },
});

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
};

export default withVanillaExtract(nextConfig);
