"use client";
import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";
import { Check } from "lucide-react";
export function Checkbox(props: CheckboxPrimitive.Root.Props) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className="relative inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border border-[var(--rule)] bg-paper align-middle text-paper hover:border-accent data-checked:border-accent data-checked:bg-accent data-disabled:opacity-50"
      {...props}
    >
      <CheckboxPrimitive.Indicator data-slot="checkbox-indicator">
        <Check className="size-3.5" strokeWidth={3} />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}
