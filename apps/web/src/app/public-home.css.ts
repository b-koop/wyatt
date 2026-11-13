import { style } from "@vanilla-extract/css";
import { vars } from "@wyatt/ui/theme/theme.contract.css";

export const navbar = style({
  borderBottom: `1px solid ${vars.color.border.subtle}`,
});

export const navInner = style({
  maxWidth: "80rem",
  width: "calc(100% - 3rem)",
  minHeight: "5.25rem",
  margin: "0 auto",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: vars.space[8],
  "@media": {
    "(max-width: 760px)": {
      minHeight: "4.5rem",
      gap: vars.space[4],
    },
    "(max-width: 360px)": {
      width: "calc(100% - 2rem)",
      flexDirection: "column",
      alignItems: "stretch",
      gap: vars.space[2],
      paddingBlock: vars.space[2],
    },
  },
});

export const wordmark = style({
  display: "inline-flex",
  alignItems: "center",
  minHeight: "2.75rem",
  color: vars.color.text.primary,
  fontSize: "1.75rem",
  fontWeight: vars.font.weight.bold,
  letterSpacing: "-0.04em",
  textDecoration: "none",
});

export const navLinks = style({
  display: "flex",
  alignItems: "center",
  gap: vars.space[8],
  fontSize: vars.font.size.md,
  "@media": {
    "(max-width: 760px)": { gap: vars.space[4], fontSize: vars.font.size.sm },
    "(max-width: 520px)": { gap: vars.space[2], fontSize: "0.8125rem" },
    "(max-width: 360px)": { width: "100%", justifyContent: "space-between", gap: 0 },
  },
});

export const navLink = style({
  display: "inline-flex",
  alignItems: "center",
  minHeight: "2.75rem",
  whiteSpace: "nowrap",
  color: vars.color.text.primary,
  textDecoration: "none",
  selectors: {
    "&:hover": { color: vars.color.text.link },
    "&:focus-visible": { outline: `3px solid ${vars.color.focus.ring}`, outlineOffset: "3px", borderRadius: vars.radius.sm },
  },
});

export const navSignIn = style({
  padding: `${vars.space[3]} ${vars.space[5]}`,
  border: `1px solid ${vars.color.border.default}`,
  borderRadius: vars.radius.md,
  fontWeight: vars.font.weight.semibold,
  "@media": {
    "(max-width: 520px)": { padding: `${vars.space[2]} ${vars.space[3]}` },
  },
});

export const main = style({
  maxWidth: "80rem",
  width: "calc(100% - 3rem)",
  margin: "0 auto",
  paddingBottom: vars.space[12],
  "@media": {
    "(max-width: 520px)": { width: "calc(100% - 2rem)" },
  },
});

export const hero = style({
  position: "relative",
  display: "flex",
  alignItems: "center",
  minHeight: "38rem",
  padding: `${vars.space[16]} 0 ${vars.space[12]}`,
  overflow: "hidden",
  "@media": {
    "(max-width: 700px)": { minHeight: "unset", paddingBlock: `${vars.space[12]} ${vars.space[10]}` },
  },
});

export const heroArtwork = style({
  position: "absolute",
  zIndex: 0,
  top: "-9rem",
  right: "-24rem",
  width: "80rem",
  height: "53.333rem",
  backgroundImage: 'url("/wyatt-hero-wash.png")',
  backgroundRepeat: "no-repeat",
  backgroundPosition: "center right",
  backgroundSize: "contain",
  opacity: 0.5,
  pointerEvents: "none",
  "@media": {
    "(max-width: 700px)": { display: "none" },
  },
});

export const heroContent = style({
  position: "relative",
  zIndex: 1,
  maxWidth: "47rem",
});

export const title = style({
  maxWidth: "9.75em",
  margin: 0,
  fontSize: "clamp(3rem, 5vw, 4.5rem)",
  fontWeight: vars.font.weight.bold,
  letterSpacing: "-0.055em",
  lineHeight: 1.04,
  "@media": {
    "(max-width: 520px)": { fontSize: "clamp(2.75rem, 11vw, 3.5rem)" },
  },
});

export const lede = style({
  maxWidth: "43ch",
  margin: `${vars.space[5]} 0 0`,
  color: vars.color.text.secondary,
  fontSize: vars.font.size.xl,
  lineHeight: vars.font.lineHeight.relaxed,
});

export const actions = style({
  display: "flex",
  alignItems: "center",
  gap: vars.space[3],
  flexWrap: "wrap",
  marginTop: vars.space[8],
});

const actionBase = {
  minHeight: "3.5rem",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  padding: `${vars.space[3]} ${vars.space[6]}`,
  border: `1px solid ${vars.color.accent.solid}`,
  borderRadius: vars.radius.md,
  fontSize: vars.font.size.lg,
  fontWeight: vars.font.weight.semibold,
  textDecoration: "none",
  transition: `background-color ${vars.motion.duration.fast} ${vars.motion.easing.standard}, color ${vars.motion.duration.fast} ${vars.motion.easing.standard}`,
  selectors: {
    "&:focus-visible": { outline: `3px solid ${vars.color.focus.ring}`, outlineOffset: "3px" },
  },
} as const;

export const primaryAction = style({
  ...actionBase,
  background: vars.color.accent.solid,
  color: vars.color.accent.onSolid,
  selectors: {
    ...actionBase.selectors,
    "&:hover": { background: vars.color.accent.solidHover, borderColor: vars.color.accent.solidHover },
  },
});

export const secondaryAction = style({
  ...actionBase,
  background: "transparent",
  color: vars.color.text.primary,
  borderColor: vars.color.border.default,
  selectors: {
    ...actionBase.selectors,
    "&:hover": { background: vars.color.surface.default },
  },
});

export const actionNote = style({
  margin: `${vars.space[3]} 0 0`,
  color: vars.color.text.muted,
  fontSize: vars.font.size.sm,
});

export const areas = style({
  paddingTop: vars.space[10],
  borderTop: `1px solid ${vars.color.border.subtle}`,
});

export const sectionTitle = style({
  margin: 0,
  fontSize: vars.font.size["2xl"],
  letterSpacing: "-0.03em",
});

export const areaGrid = style({
  listStyle: "none",
  display: "grid",
  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  gap: vars.space[4],
  margin: `${vars.space[8]} 0 0`,
  padding: 0,
  "@media": {
    "(max-width: 760px)": { gridTemplateColumns: "repeat(2, minmax(0, 1fr))" },
    "(max-width: 520px)": { gridTemplateColumns: "minmax(0, 1fr)" },
  },
});

export const areaCard = style({
  minHeight: "11rem",
  padding: vars.space[6],
  border: `1px solid ${vars.color.border.subtle}`,
  borderRadius: vars.radius.xl,
  background: vars.color.surface.default,
});

export const areaIcon = style({
  display: "block",
  width: "2.5rem",
  height: "2.5rem",
  marginBottom: vars.space[3],
  color: vars.color.accent.solid,
});

export const areaTitle = style({
  margin: 0,
  fontSize: vars.font.size.lg,
  fontWeight: vars.font.weight.semibold,
});

export const areaDescription = style({
  maxWidth: "30ch",
  margin: `${vars.space[3]} 0 0`,
  color: vars.color.text.secondary,
  lineHeight: vars.font.lineHeight.relaxed,
});

export const customization = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: vars.space[4],
  marginTop: vars.space[6],
  paddingTop: vars.space[5],
  borderTop: `1px solid ${vars.color.border.subtle}`,
  color: vars.color.text.secondary,
  "@media": {
    "(max-width: 520px)": { alignItems: "flex-start", flexDirection: "column" },
  },
});

export const customizationText = style({
  margin: 0,
});

export const customizationLink = style({
  color: vars.color.text.link,
  fontWeight: vars.font.weight.semibold,
  textDecoration: "none",
  whiteSpace: "nowrap",
  selectors: {
    "&:hover": { color: vars.color.text.linkHover, textDecoration: "underline" },
  },
});
