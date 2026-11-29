"use client";

import { EXPENSE_CATEGORY_MAP } from "@/lib/constants";
import { formatINR } from "@/lib/format";
import { getExpenseCategoryLabel, getStrings } from "@/lib/i18n";
import { AppLanguage, ExpenseCategory } from "@/types/hisaab";

export interface CategoryTotalItem {
  category: ExpenseCategory;
  total: number;
  percentage: number;
}

interface CategoryPieChartProps {
  items: CategoryTotalItem[];
  totalAmount: number;
  language: AppLanguage;
}

export function CategoryPieChart({
  items,
  totalAmount,
  language,
}: CategoryPieChartProps) {
  const t = getStrings(language);
  const radius = 38;
  const circumference = 2 * Math.PI * radius;

  let cumulativeFraction = 0;

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-100">
          {t.categoryWiseExpense}
        </h3>
        <span className="text-xs text-slate-400">
          {items.length} {items.length === 1 ? "category" : "categories"}
        </span>
      </div>

      {totalAmount <= 0 || items.length === 0 ? (
        <p className="py-4 text-center text-sm text-slate-400">
          Is mahine koi kharcha nahi hai.
        </p>
      ) : (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          {/* SVG Donut / Pie Chart */}
          <div className="relative mx-auto h-40 w-40 shrink-0">
            <svg
              viewBox="0 0 100 100"
              className="h-full w-full -rotate-90"
              role="img"
              aria-label="Category wise expense pie chart"
            >
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="transparent"
                stroke="#1e293b"
                strokeWidth="16"
              />
              {items.map((item) => {
                const fraction = item.total / totalAmount;
                const dashLength = fraction * circumference;
                const dashOffset = -cumulativeFraction * circumference;
                cumulativeFraction += fraction;
                const meta = EXPENSE_CATEGORY_MAP[item.category];

                return (
                  <circle
                    key={item.category}
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="transparent"
                    stroke={meta.hex}
                    strokeWidth="16"
                    strokeDasharray={`${dashLength} ${circumference}`}
                    strokeDashoffset={dashOffset}
                  />
                );
              })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Total
              </span>
              <span className="max-w-full truncate text-sm font-extrabold text-white">
                {formatINR(totalAmount)}
              </span>
            </div>
          </div>

          {/* Category Breakdown Bars */}
          <div className="flex-1 space-y-2.5">
            {items.map((item) => {
              const meta = EXPENSE_CATEGORY_MAP[item.category];
              return (
                <div key={item.category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-semibold text-slate-200">
                      <span>{meta.emoji}</span>
                      <span>
                        {getExpenseCategoryLabel(item.category, language)}
                      </span>
                      <span className="text-[11px] font-normal text-slate-400">
                        ({Math.round(item.percentage)}%)
                      </span>
                    </span>
                    <span className="font-bold text-white">
                      {formatINR(item.total)}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(item.percentage, 3)}%`,
                        backgroundColor: meta.hex,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
