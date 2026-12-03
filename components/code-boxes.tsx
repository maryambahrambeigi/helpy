"use client";

import { useRef } from "react";

export function CodeBoxes({
  value,
  onChange,
  onComplete,
  label,
}: {
  value: string;
  onChange: (next: string) => void;
  onComplete: (code: string) => void;
  label: string;
}) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: 6 }, (_, index) => value[index] ?? "");

  function write(next: string) {
    const clean = next.replace(/\D/g, "").slice(0, 6);
    onChange(clean);
    if (clean.length === 6) onComplete(clean);
  }

  return (
    <div role="group" aria-label={label} className="flex justify-between gap-2" dir="ltr">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(node) => {
            refs.current[index] = node;
          }}
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          aria-label={`${label} ${index + 1}`}
          maxLength={1}
          value={digit}
          className="h-14 w-11 rounded-xl border bg-card text-center text-2xl font-bold"
          onChange={(event) => {
            const typed = event.target.value.replace(/\D/g, "");
            if (typed.length > 1) {
              write(typed);
              refs.current[Math.min(5, typed.length - 1)]?.focus();
              return;
            }
            const chars = digits.slice();
            chars[index] = typed;
            write(chars.join(""));
            if (typed && index < 5) refs.current[index + 1]?.focus();
          }}
          onKeyDown={(event) => {
            if (event.key === "Backspace" && !digits[index] && index > 0) refs.current[index - 1]?.focus();
          }}
          onPaste={(event) => {
            event.preventDefault();
            write(event.clipboardData.getData("text"));
            refs.current[5]?.focus();
          }}
        />
      ))}
    </div>
  );
}
