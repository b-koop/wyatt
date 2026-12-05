// Import order matters: layers.css must come first so the @layer order is emitted before any layered rule.
import "@wyatt/ui/theme/layers.css";
import "@wyatt/ui/theme/theme.base.css";
import "./global.css";

import type { Metadata } from "next";
import { prePaintScript } from "@wyatt/ui";
import { organizationStyle } from "@/lib/organization";

export const metadata: Metadata = {
  title: "Wyatt",
  description: "A clearer home for people operations.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-scheme / data-contrast are set by prePaintScript before hydration
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: prePaintScript }} />
        <style id="wy-organization" dangerouslySetInnerHTML={{ __html: organizationStyle }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
