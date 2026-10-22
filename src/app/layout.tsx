// Import order matters: layers.css must come first so the @layer order is emitted before any layered rule.
import "@theme/layers.css";
import "@theme/theme.base.css";
import "./global.css";

import type { Metadata } from "next";
import { prePaintScript } from "@theme/tenant";
import { tenantStyle } from "@/lib/tenant";

export const metadata: Metadata = {
  title: "Wyatt",
  description: "Wyatt ERP",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-scheme / data-contrast are set by prePaintScript before hydration
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: prePaintScript }} />
        <style id="wy-tenant" dangerouslySetInnerHTML={{ __html: tenantStyle }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
