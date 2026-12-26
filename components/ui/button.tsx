"use client";
import { Button as ButtonPrimitive } from "@base-ui/react/button";

export const buttonVariants = {
  plain: "",
  default:
    "inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 font-semibold text-paper hover:bg-[color-mix(in_srgb,var(--accent),var(--ink)_16%)]",
  outline:
    "inline-flex items-center justify-center gap-2 rounded-lg border border-accent px-3.5 py-2.5 text-sm font-semibold text-accent hover:bg-accent/10",
  link: "text-sm text-muted underline-offset-4 hover:text-accent hover:underline",
};
type ButtonProps = ButtonPrimitive.Props & {
  variant?: keyof typeof buttonVariants;
  className?: string;
};

export function Button({ variant = "plain", className = "", ...props }: ButtonProps) {
  return (
    <ButtonPrimitive
      data-slot="button"
      data-variant={variant}
      className={`select-none disabled:cursor-not-allowed disabled:opacity-50 ${buttonVariants[variant]} ${className}`}
      {...props}
    />
  );
}
