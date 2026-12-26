"use client";
import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group";
import { Toggle } from "@base-ui/react/toggle";

export function ToggleGroup({
  label,
  options,
  value,
  onValueChange,
}: {
  label: string;
  options: readonly string[];
  value: string;
  onValueChange: (value: string) => void;
}) {
  return (
    <ToggleGroupPrimitive
      data-slot="toggle-group"
      aria-label={label}
      className="inline-flex items-center gap-0.5 rounded-lg bg-accent/10 p-[3px] text-sm"
      value={[value]}
      onValueChange={([next]) => {
        if (next) onValueChange(next);
      }}
    >
      {options.map((option) => (
        <Toggle
          data-slot="toggle-group-item"
          key={option}
          value={option}
          className="min-h-[34px] rounded-md px-3 text-secondary hover:bg-accent/10 aria-pressed:bg-accent aria-pressed:text-paper"
        >
          {option}
        </Toggle>
      ))}
    </ToggleGroupPrimitive>
  );
}
