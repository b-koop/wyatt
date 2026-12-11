import { style } from "@vanilla-extract/css";
import { vars } from "@wyatt/ui/theme/theme.contract.css";

export const main = style({
  maxWidth: "72rem",
  margin: "0 auto",
  padding: `${vars.space["10"]} ${vars.space["6"]}`,
  display: "grid",
  gap: vars.space["8"],
});
export const header = style({ display: "grid", gap: vars.space["3"] });
export const title = style({ margin: 0, fontSize: vars.font.size["3xl"] });
export const lede = style({ margin: 0, color: vars.color.text.secondary, maxWidth: "48ch" });
export const actions = style({ display: "flex", gap: vars.space["3"], flexWrap: "wrap" });
export const grid = style({
  listStyle: "none", margin: 0, padding: 0,
  display: "grid", gap: vars.space["3"],
  gridTemplateColumns: "repeat(auto-fill, minmax(15rem, 1fr))",
});
export const card = style({
  padding: vars.space["4"],
  background: vars.color.surface.default,
  border: `1px solid ${vars.color.border.subtle}`,
  borderRadius: vars.radius.lg,
  boxShadow: vars.elevation.flat,
});
export const cardTitle = style({ margin: 0, fontSize: vars.font.size.md });
export const cardMeta = style({ margin: `${vars.space["1"]} 0 0`, fontSize: vars.font.size.sm, color: vars.color.text.muted });
export const publicHomeLink = style({
  display: "inline-flex",
  alignItems: "center",
  width: "fit-content",
  minHeight: "2.75rem",
  color: vars.color.text.link,
  fontWeight: vars.font.weight.semibold,
  textDecoration: "none",
  selectors: {
    "&:hover": { color: vars.color.text.linkHover, textDecoration: "underline" },
    "&:focus-visible": { outline: `3px solid ${vars.color.focus.ring}`, outlineOffset: "3px", borderRadius: vars.radius.sm },
  },
});

export const workspaceHeader = style({
  paddingBlock: vars.space[10],
  borderBottom: `1px solid ${vars.color.border.subtle}`,
});

export const workspaceTitle = style({
  margin: `0 0 ${vars.space[3]}`,
  fontSize: "clamp(2rem, 5vw, 3.5rem)",
  letterSpacing: "-0.04em",
  overflowWrap: "anywhere",
});

export const workspaceDetails = style({
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 14rem), 1fr))",
  gap: vars.space[4],
  marginTop: vars.space[6],
});

export const workspaceCard = style([card, {
  padding: vars.space[6],
  borderRadius: vars.radius.xl,
  overflowWrap: "anywhere",
}]);
