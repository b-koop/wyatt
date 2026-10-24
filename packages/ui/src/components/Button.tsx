import type { ButtonHTMLAttributes } from "react";
import { button, type ButtonVariants } from "../../theme/button.css";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & NonNullable<ButtonVariants>;

export function Button({ tone, size, fullWidth, className, type = "button", ...rest }: Props) {
  const cls = button({ tone, size, fullWidth });
  return <button type={type} className={className ? `${cls} ${className}` : cls} {...rest} />;
}
