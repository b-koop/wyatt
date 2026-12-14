import { style } from "@vanilla-extract/css";
import { vars } from "@wyatt/ui/theme/theme.contract.css";

const compactLayout = "(max-width: 48rem)";

export const shell = style({
  display: "grid",
  minHeight: "100dvh",
  gridTemplateColumns: "14rem minmax(0, 1fr)",
  "@media": {
    [compactLayout]: { gridTemplateColumns: "minmax(0, 1fr)" },
  },
});

export const navbar = style({
  position: "sticky",
  top: 0,
  alignSelf: "start",
  height: "100dvh",
  overflowY: "auto",
  padding: vars.space[6],
  background: vars.color.surface.inverse,
  color: vars.color.text.inverse,
  "@media": {
    [compactLayout]: { position: "static", height: "auto", padding: vars.space[4] },
  },
});

export const navInner = style({
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  gap: vars.space[8],
  "@media": {
    [compactLayout]: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      flexWrap: "wrap",
      gap: vars.space[2],
    },
  },
});

export const wordmark = style({
  display: "inline-flex",
  alignItems: "center",
  gap: vars.space[3],
  minHeight: "2.75rem",
  color: "inherit",
  fontSize: vars.font.size.lg,
  fontWeight: vars.font.weight.bold,
  textDecoration: "none",
  selectors: {
    "&:focus-visible": { outline: "2px solid currentColor", outlineOffset: "3px" },
  },
});

export const brandMark = style({
  display: "grid",
  placeItems: "center",
  width: "2.25rem",
  height: "2.25rem",
  flexShrink: 0,
  borderRadius: vars.radius.xl,
  background: vars.color.accent.subtle,
  color: vars.color.accent.text,
});

export const navLinks = style({
  display: "flex",
  flexDirection: "column",
  gap: vars.space[1],
  width: "100%",
  fontSize: vars.font.size.sm,
  "@media": {
    [compactLayout]: { flexDirection: "row", flexWrap: "wrap", width: "auto" },
  },
});

export const navLink = style({
  display: "inline-flex",
  alignItems: "center",
  minHeight: "2.75rem",
  paddingInline: vars.space[3],
  borderRadius: vars.radius.lg,
  color: "inherit",
  textDecoration: "none",
  selectors: {
    "&:hover, &:focus-visible": {
      background: vars.color.accent.subtle,
      color: vars.color.accent.text,
    },
    "&:focus-visible": { outline: "2px solid currentColor", outlineOffset: "-4px" },
  },
});

export const navSignIn = style({ fontWeight: vars.font.weight.semibold });
