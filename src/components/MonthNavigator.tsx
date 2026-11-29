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
    <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-900/90 px-3 py-2.5">
      <button
        type="button"
        onClick={onPrev}
        aria-label="Pichla Mahina"
        className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-800 text-slate-200 transition active:scale-95 hover:bg-slate-700"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>

      <div className="flex flex-col items-center">
        <span className="text-base font-bold tracking-tight text-slate-100">
          {getMonthLabel(year, monthIndex)}
        </span>
        {showTodayButton && onJumpToday && (
          <button
            type="button"
            onClick={onJumpToday}
            className="mt-0.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
          >
            Aaj par wapas jao
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={onNext}
        aria-label="Agla Mahina"
        className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-800 text-slate-200 transition active:scale-95 hover:bg-slate-700"
      >
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  );
}
