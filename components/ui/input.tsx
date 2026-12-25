// Adapted from shadcn/ui base-nova Input. See components/ui/LICENSE.md.
import type { ComponentProps } from "react";
import { Input as InputPrimitive } from "@base-ui/react/input";

export function Input({ className = "", type, ...props }: ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={`min-w-0 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      {...props}
    />
  );
}
