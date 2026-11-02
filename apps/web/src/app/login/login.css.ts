import { style } from "@vanilla-extract/css";
import { vars } from "@wyatt/ui/theme/theme.contract.css";

export const main = style({
  maxWidth: "36rem",
  margin: "0 auto",
  padding: `${vars.space["10"]} ${vars.space["6"]}`,
  display: "grid",
  gap: vars.space["6"],
});

export const heading = style({ display: "grid", gap: vars.space["3"] });
export const muted = style({ color: vars.color.text.secondary, margin: 0 });

export const providerList = style({
  listStyle: "none",
  padding: 0,
  margin: 0,
  display: "grid",
  gap: vars.space["3"],
});
