"use client";

import { Button } from "@/components/ui/button";
import { useRef, type ComponentProps } from "react";
import { Search, X } from "lucide-react";
import { Input } from "./input";

type SearchFieldProps = Pick<
  ComponentProps<"input">,
  "onKeyDown" | "onBlur" | "aria-controls" | "aria-activedescendant" | "aria-describedby"
> & {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  compact?: boolean;
};

export function SearchField({
  label,
  placeholder,
  value,
  onChange,
  compact,
  ...inputProps
}: SearchFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className={compact ? "search-field search-field-small" : "search-field"}>
      <Search size={compact ? 16 : 20} aria-hidden />
      <Input
        {...inputProps}
        ref={input}
        type="search"
        aria-label={label}
        placeholder={placeholder}
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {value && (
        <Button
          type="button"
          aria-label="清空输入"
          className="search-clear"
          onClick={() => {
            onChange("");
            input.current?.focus();
          }}
        >
          <X size={14} aria-hidden />
        </Button>
      )}
    </div>
  );
}
