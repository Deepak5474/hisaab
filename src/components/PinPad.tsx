"use client";

import { useEffect } from "react";
import { Delete } from "lucide-react";

interface PinPadProps {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  onComplete?: (pin: string) => void;
}

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

export function PinPad({
  value,
  onChange,
  disabled = false,
  onComplete,
}: PinPadProps) {
  const pushDigit = (digit: string) => {
    if (disabled || value.length >= 4) return;
    const next = value + digit;
    onChange(next);
    if (next.length === 4 && onComplete) {
      onComplete(next);
    }
  };

  const handleBackspace = () => {
    if (disabled || value.length === 0) return;
    onChange(value.slice(0, -1));
  };

  const handleClear = () => {
    if (disabled || value.length === 0) return;
    onChange("");
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (disabled) return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        pushDigit(e.key);
      } else if (e.key === "Backspace") {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === "Escape") {
        e.preventDefault();
        handleClear();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return (
    <div className="space-y-5">
      {/* 4 PIN Dots */}
      <div className="flex items-center justify-center gap-4">
        {[0, 1, 2, 3].map((idx) => {
          const filled = idx < value.length;
          return (
            <div
              key={idx}
              style={
                filled
                  ? {
                      borderColor: "var(--h-accent)",
                      backgroundColor: "var(--h-accent)",
                    }
                  : {
                      borderColor: "var(--h-border-strong)",
                      backgroundColor: "var(--h-input)",
                    }
              }
              className={`h-4 w-4 rounded-full border-2 transition-all duration-150 ${
                filled ? "scale-110 shadow-sm" : ""
              }`}
            />
          );
        })}
      </div>

      {/* Numeric Keypad */}
      <div className="mx-auto grid max-w-[280px] grid-cols-3 gap-2.5">
        {KEYS.map((digit) => (
          <button
            key={digit}
            type="button"
            disabled={disabled}
            onClick={() => pushDigit(digit)}
            className="h-glass-surface flex h-14 items-center justify-center text-xl font-extrabold text-[var(--h-text)] transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {digit}
          </button>
        ))}

        <button
          type="button"
          disabled={disabled}
          onClick={handleClear}
          className="h-subtle flex h-14 items-center justify-center rounded-2xl border text-xs font-bold text-[var(--h-muted)] transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Clear
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => pushDigit("0")}
          className="h-glass-surface flex h-14 items-center justify-center text-xl font-extrabold text-[var(--h-text)] transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
        >
          0
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={handleBackspace}
          aria-label="Backspace"
          className="h-subtle flex h-14 items-center justify-center rounded-2xl border text-[var(--h-text-2)] transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Delete className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
