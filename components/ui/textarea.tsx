import type { ComponentProps } from "react";

export function Textarea({ className = "", ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={`block min-h-16 w-full resize-y rounded-lg border border-line bg-paper px-3 py-2 text-base leading-relaxed placeholder:text-muted focus-visible:border-accent disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      {...props}
    />
  );
}
