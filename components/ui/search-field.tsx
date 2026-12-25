"use client";

import { useRef } from "react";
import { Search, X } from "lucide-react";
import { Input } from "./input";

type SearchFieldProps = {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  compact?: boolean;
};

export function SearchField({ label, placeholder, value, onChange, compact }: SearchFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className={compact ? "search-field search-field-small" : "search-field"}>
      <Search size={compact ? 16 : 20} aria-hidden />
      <Input
        ref={input}
        type="search"
        aria-label={label}
        placeholder={placeholder}
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {value && (
        <button
          type="button"
          aria-label="清空输入"
          className="search-clear"
          onClick={() => {
            onChange("");
            input.current?.focus();
          }}
        >
          <X size={14} aria-hidden />
        </button>
      )}
    </div>
  );
}
