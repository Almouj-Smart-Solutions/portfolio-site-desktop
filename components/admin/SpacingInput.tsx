"use client";

import { useState } from "react";

export default function SpacingInput({
  value,
  onChange,
  label = "Space after",
  min = -2,
  max = 4,
  unit = "em",
}: {
  value: number;
  onChange: (value: number) => void;
  label?: string;
  min?: number;
  max?: number;
  unit?: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? String(value);

  return (
    <label className="layout-spacing">
      {label}
      <input
        type="text"
        inputMode="decimal"
        value={shown}
        onFocus={() => setDraft(String(value))}
        onChange={(event) => {
          const raw = event.target.value.trim();
          setDraft(raw);
          if (raw === "" || raw === "-" || raw === "." || raw === "-.") return;
          const next = Number(raw);
          if (Number.isFinite(next)) onChange(Math.min(max, Math.max(min, next)));
        }}
        onBlur={() => {
          const next = Number(draft);
          onChange(Number.isFinite(next) ? Math.min(max, Math.max(min, next)) : 0);
          setDraft(null);
        }}
      />
      <span>{unit}</span>
    </label>
  );
}
