"use client";

import { useRef } from "react";

/** Text input with a one-tap clear (x) button that refocuses the field. */
export default function SearchInput({
  id,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div style={{ position: "relative" }}>
      <input
        ref={ref}
        id={id}
        className="inp"
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{ paddingRight: 44, width: "100%" }}
      />
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            onChange("");
            ref.current?.focus();
          }}
          style={{
            position: "absolute",
            right: 6,
            top: "50%",
            transform: "translateY(-50%)",
            width: 32,
            height: 32,
            borderRadius: 16,
            border: "none",
            background: "rgba(0,0,0,0.08)",
            cursor: "pointer",
            fontSize: 18,
            lineHeight: "32px",
            padding: 0,
          }}
        >
          ×
        </button>
      )}
    </div>
  );
}
