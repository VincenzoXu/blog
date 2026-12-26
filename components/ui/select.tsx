"use client";

// shadcn/ui base-nova Select, adapted to the blog's colors and single-choice fields.
import { Select as SelectPrimitive } from "@base-ui/react/select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import type { ReactNode } from "react";

export const Select = SelectPrimitive.Root;
export const SelectValue = SelectPrimitive.Value;

export function SelectTrigger({
  children,
  className = "",
  ...props
}: SelectPrimitive.Trigger.Props & { className?: string }) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      className={`group inline-flex min-h-10 items-center gap-2 rounded-lg border border-line bg-paper py-2 pr-2.5 pl-3 text-sm font-medium text-ink whitespace-nowrap select-none hover:border-accent/60 hover:bg-accent/5 data-popup-open:border-accent data-popup-open:bg-accent/5 disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon className="ml-auto text-muted group-data-popup-open:rotate-180 group-data-popup-open:text-accent">
        <ChevronDown size={16} />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

export function SelectContent({
  children,
  align = "start",
}: {
  children: ReactNode;
  align?: "start" | "end";
}) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Positioner
        alignItemWithTrigger={false}
        align={align}
        sideOffset={6}
        collisionPadding={10}
        className="isolate z-50"
      >
        <SelectPrimitive.Popup
          data-slot="select-content"
          className="relative min-w-[max(9rem,var(--anchor-width))] max-w-(--available-width) overflow-hidden rounded-xl border border-line bg-popover text-ink shadow-[0_10px_32px_-10px_color-mix(in_srgb,var(--shadow)_32%,transparent)] outline-none"
        >
          <SelectPrimitive.ScrollUpArrow className="inset-x-0 top-0 z-10 flex justify-center bg-popover text-muted">
            <ChevronUp size={16} />
          </SelectPrimitive.ScrollUpArrow>
          <SelectPrimitive.List className="max-h-[min(21rem,42dvh,calc(var(--available-height)-2px))] scroll-py-1 overflow-y-auto overscroll-contain p-1 outline-none">
            {children}
          </SelectPrimitive.List>
          <SelectPrimitive.ScrollDownArrow className="inset-x-0 bottom-0 z-10 flex justify-center bg-popover text-muted">
            <ChevronDown size={16} />
          </SelectPrimitive.ScrollDownArrow>
        </SelectPrimitive.Popup>
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  );
}

export function SelectItem({
  children,
  detail,
  ...props
}: SelectPrimitive.Item.Props & { detail?: ReactNode }) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className="relative flex min-h-10 cursor-pointer items-center gap-4 rounded-lg py-2 pr-9 pl-3 text-sm whitespace-nowrap text-secondary outline-none select-none data-highlighted:bg-accent/10 data-selected:font-semibold data-selected:text-accent data-disabled:opacity-50"
      {...props}
    >
      <SelectPrimitive.ItemText className="flex-1">{children}</SelectPrimitive.ItemText>
      {detail && (
        <span aria-hidden className="font-mono text-xs font-normal text-muted">
          {detail}
        </span>
      )}
      <SelectPrimitive.ItemIndicator className="absolute right-2.5 text-accent">
        <Check size={16} strokeWidth={2.5} />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
}

type SelectFieldProps<T extends string | number> = {
  label: string;
  value: T;
  onValueChange: (value: T) => void;
  items: readonly { value: T; label: string; detail?: ReactNode }[];
  icon?: ReactNode;
  compact?: boolean;
};

export function SelectField<T extends string | number>({
  label,
  value,
  onValueChange,
  items,
  icon,
  compact,
}: SelectFieldProps<T>) {
  return (
    <Select<T>
      items={items}
      value={value}
      onValueChange={(next) => {
        if (next !== null) onValueChange(next);
      }}
    >
      <SelectTrigger
        aria-label={label}
        className={compact ? "min-h-9 border-transparent bg-transparent px-2 text-accent" : ""}
      >
        {icon}
        <SelectValue data-slot="select-value" />
      </SelectTrigger>
      <SelectContent align={compact ? "end" : "start"}>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value} detail={item.detail}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
