import type { ComponentProps } from "react";

export function Kbd({ className = "", ...props }: ComponentProps<"kbd">) {
  return (
    <kbd
      data-slot="kbd"
      className={`pointer-events-none w-fit rounded-[5px] border border-line bg-paper px-1.5 py-px font-[inherit] text-xs leading-[18px] shadow-[0_1px_var(--line)] select-none ${className}`}
      {...props}
    />
  );
}
