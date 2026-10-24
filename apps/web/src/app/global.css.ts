// Page-level base styles, kept in the wy-reset layer so organization and component rules win.
import { globalStyle } from "@vanilla-extract/css";
import { reset } from "@wyatt/ui/theme/layers.css";
import { vars } from "@wyatt/ui/theme/theme.contract.css";

const inReset = (rule: Parameters<typeof globalStyle>[1]) => ({ "@layer": { [reset]: rule } });

globalStyle("*, *::before, *::after", inReset({ boxSizing: "border-box" }));
globalStyle("html, body", inReset({ margin: 0, padding: 0 }));
globalStyle("body", inReset({
  minHeight: "100dvh",
  background: vars.color.surface.canvas,
  color: vars.color.text.primary,
  fontFamily: vars.font.family.body,
  fontSize: vars.font.size.md,
  lineHeight: vars.font.lineHeight.normal,
  WebkitFontSmoothing: "antialiased",
}));
globalStyle("h1, h2, h3", inReset({ fontFamily: vars.font.family.heading, lineHeight: vars.font.lineHeight.tight }));
globalStyle("a", inReset({ color: vars.color.text.link }));
