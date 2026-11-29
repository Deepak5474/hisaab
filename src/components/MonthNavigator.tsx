"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { getMonthLabel } from "@/lib/format";

interface MonthNavigatorProps {
  year: number;
  monthIndex: number;
  onPrev: () => void;
  onNext: () => void;
  onJumpToday?: () => void;
  showTodayButton?: boolean;
}

export function MonthNavigator({
  year,
  monthIndex,
  onPrev,
  onNext,
  onJumpToday,
  showTodayButton = false,
}: MonthNavigatorProps) {
  return (
    <div className="h-glass-surface flex items-center justify-between gap-2 px-3 py-2.5">
      <button
        type="button"
        onClick={onPrev}
        aria-label="Pichla Mahina"
        className="h-subtle flex h-11 w-11 items-center justify-center rounded-xl border text-[var(--h-text)] transition active:scale-95"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>

      <div className="flex flex-col items-center">
        <span className="text-base font-bold tracking-tight text-[var(--h-text)]">
          {getMonthLabel(year, monthIndex)}
        </span>
        {showTodayButton && onJumpToday && (
          <button
            type="button"
            onClick={onJumpToday}
            className="mt-0.5 text-xs font-semibold text-[var(--h-accent-text)] hover:opacity-80"
          >
            Aaj par wapas jao
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={onNext}
        aria-label="Agla Mahina"
        className="h-subtle flex h-11 w-11 items-center justify-center rounded-xl border text-[var(--h-text)] transition active:scale-95"
      >
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  );
}
