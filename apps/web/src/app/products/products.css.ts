import { globalStyle, style } from "@vanilla-extract/css";
import { vars } from "@wyatt/ui/theme/theme.contract.css";

const focus = {
  selectors: {
    "&:focus-visible": {
      outline: `3px solid ${vars.color.focus.ring}`,
      outlineOffset: "4px",
    },
  },
} as const;

export const navbar = style({ borderBottom: `1px solid ${vars.color.border.subtle}` });

export const skipLink = style({
  ...focus,
  position: "absolute",
  zIndex: vars.zIndex.overlay,
  top: 0,
  left: vars.space[4],
  transform: "translateY(-150%)",
  padding: `${vars.space[3]} ${vars.space[4]}`,
  borderRadius: vars.radius.md,
  background: vars.color.surface.inverse,
  color: vars.color.text.inverse,
  fontWeight: vars.font.weight.semibold,
  textDecoration: "none",
  selectors: { "&:focus-visible": { transform: "translateY(0.5rem)", outline: `3px solid ${vars.color.focus.ring}`, outlineOffset: "4px" } },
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
    "(max-width: 760px)": { width: "calc(100% - 2.5rem)", minHeight: "4.5rem", gap: vars.space[4] },
    "(max-width: 560px)": { alignItems: "flex-start", paddingBlock: vars.space[3], flexDirection: "column", gap: vars.space[2] },
  },
});

export const wordmark = style({
  ...focus,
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
  gap: vars.space[6],
  fontSize: vars.font.size.sm,
  "@media": {
    "(max-width: 760px)": { gap: vars.space[4], fontSize: "0.8125rem" },
    "(max-width: 560px)": { width: "100%", justifyContent: "space-between", gap: vars.space[2] },
    "(max-width: 360px)": { gap: 0, fontSize: "0.75rem" },
  },
});

export const navLink = style({
  ...focus,
  display: "inline-flex",
  alignItems: "center",
  minHeight: "2.75rem",
  whiteSpace: "nowrap",
  color: vars.color.text.primary,
  textDecoration: "none",
  selectors: { "&:hover": { color: vars.color.text.link } },
});

export const navSignIn = style({
  ...focus,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  minHeight: "2.75rem",
  paddingInline: vars.space[4],
  border: `1px solid ${vars.color.border.default}`,
  borderRadius: vars.radius.md,
  color: vars.color.text.primary,
  fontWeight: vars.font.weight.semibold,
  textDecoration: "none",
  whiteSpace: "nowrap",
  selectors: { "&:hover": { background: vars.color.surface.default } },
  "@media": { "(max-width: 360px)": { paddingInline: vars.space[2] } },
});

export const main = style({
  maxWidth: "80rem",
  width: "calc(100% - 3rem)",
  margin: "0 auto",
  selectors: { "&:focus": { outline: "none" } },
  "@media": { "(max-width: 520px)": { width: "calc(100% - 2rem)" } },
});

export const hero = style({
  position: "relative",
  overflow: "hidden",
  display: "grid",
  gridTemplateColumns: "minmax(0, 1.08fr) minmax(20rem, 0.92fr)",
  alignItems: "center",
  gap: "clamp(2rem, 5vw, 5rem)",
  minHeight: "43rem",
  paddingBlock: `${vars.space[12]} ${vars.space[16]}`,
  "@media": {
    "(max-width: 900px)": { gridTemplateColumns: "minmax(0, 1fr)", gap: vars.space[10], paddingBlock: vars.space[12] },
    "(max-width: 520px)": { gap: vars.space[8], paddingBlock: vars.space[10] },
  },
});

export const heroCopy = style({ maxWidth: "40rem", position: "relative", zIndex: 1 });

export const eyebrow = style({
  display: "flex",
  alignItems: "center",
  gap: vars.space[2],
  margin: 0,
  color: vars.color.accent.text,
  fontSize: vars.font.size.xs,
  fontWeight: vars.font.weight.bold,
  letterSpacing: "0.12em",
  textTransform: "uppercase",
});

export const eyebrowMark = style({
  width: "0.55rem",
  height: "0.55rem",
  borderRadius: vars.radius.pill,
  background: vars.color.accent.solid,
  boxShadow: `0 0 0 0.3rem ${vars.color.accent.subtle}`,
});

export const heroTitle = style({
  maxWidth: "12ch",
  margin: `${vars.space[5]} 0 0`,
  fontSize: "clamp(3.6rem, 7.4vw, 6.5rem)",
  fontWeight: vars.font.weight.bold,
  letterSpacing: "-0.065em",
  lineHeight: 0.99,
  "@media": { "(max-width: 520px)": { fontSize: "clamp(3rem, 13vw, 4.15rem)" } },
});

export const heroLede = style({
  maxWidth: "41ch",
  margin: `${vars.space[6]} 0 0`,
  color: vars.color.text.secondary,
  fontSize: "clamp(1.05rem, 1.8vw, 1.25rem)",
  lineHeight: vars.font.lineHeight.relaxed,
});

export const heroActions = style({
  display: "flex",
  alignItems: "center",
  gap: vars.space[5],
  flexWrap: "wrap",
  marginTop: vars.space[8],
});

const actionBase = {
  ...focus,
  minHeight: "3.5rem",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: vars.space[2],
  padding: `${vars.space[3]} ${vars.space[6]}`,
  border: `1px solid ${vars.color.accent.solid}`,
  borderRadius: vars.radius.md,
  fontSize: vars.font.size.md,
  fontWeight: vars.font.weight.semibold,
  textDecoration: "none",
  transition: `background-color ${vars.motion.duration.fast} ${vars.motion.easing.standard}, border-color ${vars.motion.duration.fast} ${vars.motion.easing.standard}`,
} as const;

export const primaryAction = style({
  ...actionBase,
  background: vars.color.accent.solid,
  color: vars.color.accent.onSolid,
  selectors: { ...actionBase.selectors, "&:hover": { background: vars.color.accent.solidHover, borderColor: vars.color.accent.solidHover } },
});

export const textAction = style({
  ...focus,
  display: "inline-flex",
  alignItems: "center",
  gap: vars.space[2],
  minHeight: "2.75rem",
  color: vars.color.text.primary,
  fontWeight: vars.font.weight.semibold,
  textDecoration: "none",
  selectors: { "&:hover": { color: vars.color.text.link, textDecoration: "underline" } },
});

export const heroNote = style({
  margin: `${vars.space[4]} 0 0`,
  color: vars.color.text.muted,
  fontSize: vars.font.size.sm,
});

export const previewWrap = style({ position: "relative", maxWidth: "37rem", justifySelf: "end", width: "100%", "@media": { "(max-width: 900px)": { justifySelf: "center" } } });
export const heroImage = style({
  position: "relative",
  minHeight: "29rem",
  overflow: "hidden",
  borderRadius: "0.25rem",
  backgroundImage: "url('/wyatt-hero-wash.png')",
  backgroundSize: "cover",
  backgroundPosition: "center",
  boxShadow: vars.elevation.raised,
  "@media": { "(max-width: 520px)": { minHeight: "19rem" } },
});
export const previewCaption = style({ position: "relative", margin: `${vars.space[3]} 0 0`, color: vars.color.text.muted, fontSize: vars.font.size.xs, fontWeight: vars.font.weight.bold, letterSpacing: "0.12em" });

export const areasSection = style({ paddingBlock: `${vars.space[12]} ${vars.space[16]}`, borderTop: `1px solid ${vars.color.border.subtle}` });
export const sectionIntro = style({ maxWidth: "46rem" });
export const sectionEyebrow = style({ margin: 0, color: vars.color.accent.text, fontSize: vars.font.size.xs, fontWeight: vars.font.weight.bold, letterSpacing: "0.12em", textTransform: "uppercase" });
export const sectionTitle = style({ maxWidth: "18ch", margin: `${vars.space[3]} 0 0`, fontSize: "clamp(2rem, 4vw, 3.2rem)", letterSpacing: "-0.05em", lineHeight: 1.05 });
export const sectionLede = style({ maxWidth: "52ch", margin: `${vars.space[4]} 0 0`, color: vars.color.text.secondary, fontSize: vars.font.size.lg, lineHeight: vars.font.lineHeight.relaxed });

export const areaGrid = style({ listStyle: "none", display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 0, margin: `${vars.space[8]} 0 0`, padding: 0, borderTop: `1px solid ${vars.color.border.subtle}`, borderBottom: `1px solid ${vars.color.border.subtle}`, "@media": { "(max-width: 760px)": { gridTemplateColumns: "1fr" } } });
export const areaCard = style({ minHeight: "14rem", padding: `${vars.space[6]} ${vars.space[5]}`, borderRight: `1px solid ${vars.color.border.subtle}`, selectors: { "&:last-child": { borderRight: "none" } }, "@media": { "(max-width: 760px)": { minHeight: "unset", display: "grid", gridTemplateColumns: "3.5rem minmax(0, 1fr)", columnGap: vars.space[4], borderRight: "none", borderBottom: `1px solid ${vars.color.border.subtle}`, paddingInline: vars.space[2], selectors: { "&:last-child": { borderBottom: "none" } } } } });
export const areaCardTop = style({ display: "flex", alignItems: "center", justifyContent: "space-between", "@media": { "(max-width: 760px)": { gridColumn: 1, gridRow: "1 / span 2", alignItems: "flex-start", paddingTop: "0.25rem" } } });
export const areaNumber = style({ color: vars.color.accent.text, fontFamily: vars.font.family.numeric, fontSize: vars.font.size.sm, letterSpacing: "0.08em" });
export const areaTitle = style({ margin: `${vars.space[8]} 0 0`, fontSize: "clamp(1.4rem, 2vw, 1.8rem)", fontWeight: vars.font.weight.semibold, letterSpacing: "-0.04em", "@media": { "(max-width: 760px)": { marginTop: 0, gridColumn: 2 } } });
export const areaDescription = style({ maxWidth: "36ch", margin: `${vars.space[3]} 0 0`, color: vars.color.text.secondary, lineHeight: vars.font.lineHeight.relaxed, "@media": { "(max-width: 760px)": { gridColumn: 2 } } });

export const customizationNote = style({ display: "flex", alignItems: "center", gap: vars.space[4], marginTop: vars.space[6], padding: `${vars.space[5]} ${vars.space[6]}`, borderRadius: vars.radius.lg, background: vars.color.surface.sunken, "@media": { "(max-width: 520px)": { alignItems: "flex-start", padding: vars.space[4] } } });
export const customizationSpark = style({ flex: "0 0 auto", color: vars.color.accent.text, fontSize: "1.7rem" });
export const customizationText = style({ margin: 0, color: vars.color.text.secondary, lineHeight: vars.font.lineHeight.relaxed });

export const fitSection = style({ paddingBlock: `${vars.space[12]} ${vars.space[16]}`, borderTop: `1px solid ${vars.color.border.subtle}` });
export const fitIntro = style({ display: "flex", alignItems: "end", justifyContent: "space-between", gap: vars.space[8], "@media": { "(max-width: 760px)": { alignItems: "flex-start", flexDirection: "column", gap: vars.space[3] } } });
export const fitGrid = style({ listStyle: "none", display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", columnGap: vars.space[8], margin: `${vars.space[8]} 0 0`, padding: 0, borderTop: `1px solid ${vars.color.border.subtle}`, "@media": { "(max-width: 680px)": { gridTemplateColumns: "1fr" } } });
export const fitCard = style({ minHeight: "15rem", display: "flex", flexDirection: "column", padding: `${vars.space[6]} ${vars.space[3]}`, borderBottom: `1px solid ${vars.color.border.subtle}`, "@media": { "(max-width: 520px)": { minHeight: "unset", paddingBlock: vars.space[5] } } });
export const sand = style({});
export const lavender = style({});
export const blue = style({});
export const green = style({});
export const fitEyebrow = style({ margin: 0, color: vars.color.accent.text, fontSize: vars.font.size.xs, fontWeight: vars.font.weight.bold, letterSpacing: "0.1em", textTransform: "uppercase" });
export const fitTitle = style({ maxWidth: "20ch", margin: `${vars.space[4]} 0 0`, fontSize: vars.font.size["2xl"], letterSpacing: "-0.04em", lineHeight: 1.08 });
export const fitDescription = style({ maxWidth: "42ch", margin: `${vars.space[3]} 0 0`, color: vars.color.text.secondary, lineHeight: vars.font.lineHeight.relaxed });
export const fitDetail = style({ margin: "auto 0 0", paddingTop: vars.space[5], color: vars.color.text.muted, fontSize: vars.font.size.sm, fontWeight: vars.font.weight.semibold });

export const costSection = style({ paddingBlock: `${vars.space[12]} ${vars.space[16]}`, borderTop: `1px solid ${vars.color.border.subtle}` });
export const costIntro = style({ display: "flex", alignItems: "end", justifyContent: "space-between", gap: vars.space[8], "@media": { "(max-width: 760px)": { alignItems: "flex-start", flexDirection: "column", gap: vars.space[3] } } });
export const competitorGrid = style({ display: "grid", gridTemplateColumns: "1fr", marginTop: vars.space[8], borderTop: `1px solid ${vars.color.border.subtle}` });
export const competitorCard = style({ display: "grid", gridTemplateColumns: "minmax(11rem, 0.72fr) minmax(0, 1fr) minmax(0, 1fr)", columnGap: vars.space[6], alignItems: "start", padding: `${vars.space[5]} ${vars.space[3]}`, borderBottom: `1px solid ${vars.color.border.subtle}`, "@media": { "(max-width: 760px)": { gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.5fr)", columnGap: vars.space[4] }, "(max-width: 600px)": { gridTemplateColumns: "1fr", gap: vars.space[4], paddingInline: 0 } } });
export const competitorHeader = style({ minHeight: 0, padding: 0, background: "transparent" });
export const competitorName = style({ margin: 0, fontSize: vars.font.size.xl, fontWeight: vars.font.weight.semibold, letterSpacing: "-0.03em" });
export const competitorCategory = style({ margin: `${vars.space[2]} 0 0`, color: vars.color.text.muted, fontSize: vars.font.size.sm, lineHeight: vars.font.lineHeight.relaxed });
export const competitorInfo = style({ display: "contents" });
export const infoLabel = style({ margin: 0, color: vars.color.accent.text, fontSize: vars.font.size.xs, fontWeight: vars.font.weight.bold, letterSpacing: "0.09em", textTransform: "uppercase" });
export const infoText = style({ margin: `${vars.space[2]} 0 0`, color: vars.color.text.secondary, fontSize: vars.font.size.sm, lineHeight: vars.font.lineHeight.relaxed });
export const sourceLinks = style({ gridColumn: "2 / -1", display: "flex", flexWrap: "wrap", gap: vars.space[2], margin: `${vars.space[3]} 0 0`, padding: 0, color: vars.color.text.muted, fontSize: vars.font.size.xs, "@media": { "(max-width: 600px)": { gridColumn: 1, marginTop: 0 } } });
export const sourceLink = style({ ...focus, display: "inline-flex", alignItems: "center", minHeight: "2.75rem", color: vars.color.text.link, textUnderlineOffset: "0.18em", selectors: { "&:hover": { color: vars.color.text.linkHover } } });
export const comparisonNote = style({ maxWidth: "90ch", margin: `${vars.space[5]} 0 0`, color: vars.color.text.muted, fontSize: vars.font.size.sm, lineHeight: vars.font.lineHeight.relaxed });

export const wyattPricing = style({ display: "grid", gridTemplateColumns: "auto minmax(0, 1fr) auto", alignItems: "center", gap: vars.space[6], marginTop: vars.space[10], padding: `${vars.space[6]} ${vars.space[8]}`, border: `1px solid ${vars.color.accent.subtle}`, borderRadius: vars.radius.xl, background: vars.color.surface.sunken, "@media": { "(max-width: 680px)": { gridTemplateColumns: "1fr", gap: vars.space[3], padding: vars.space[5] } } });
export const pricingBadge = style({ width: "fit-content", padding: `${vars.space[2]} ${vars.space[3]}`, borderRadius: vars.radius.pill, background: vars.color.accent.subtle, color: vars.color.accent.text, fontSize: vars.font.size.xs, fontWeight: vars.font.weight.bold });
export const wyattPricingCopy = style({});
globalStyle(`${wyattPricingCopy} h3`, { margin: 0, fontSize: vars.font.size.lg });
globalStyle(`${wyattPricingCopy} p`, { maxWidth: "66ch", margin: `${vars.space[2]} 0 0`, color: vars.color.text.secondary, fontSize: vars.font.size.sm, lineHeight: vars.font.lineHeight.relaxed });
export const toConfirm = style({ color: vars.color.text.muted, fontSize: vars.font.size.sm, whiteSpace: "nowrap", "@media": { "(max-width: 680px)": { justifySelf: "start" } } });

export const finalCta = style({ display: "flex", alignItems: "center", justifyContent: "space-between", gap: vars.space[8], marginBottom: vars.space[16], padding: "clamp(2rem, 5vw, 4rem)", border: `1px solid ${vars.color.border.subtle}`, borderRadius: "1.5rem", background: vars.color.surface.raised, color: vars.color.text.primary, "@media": { "(max-width: 760px)": { alignItems: "flex-start", flexDirection: "column", gap: vars.space[6] } } });
export const ctaTitle = style({ margin: `${vars.space[3]} 0 0`, fontSize: "clamp(2rem, 4vw, 3rem)", letterSpacing: "-0.05em" });
export const ctaDescription = style({ maxWidth: "50ch", margin: `${vars.space[3]} 0 0`, color: vars.color.text.secondary, lineHeight: vars.font.lineHeight.relaxed });

export const srOnly = style({ position: "absolute", width: "1px", height: "1px", padding: 0, margin: "-1px", overflow: "hidden", clip: "rect(0, 0, 0, 0)", whiteSpace: "nowrap", border: 0 });
