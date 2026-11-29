"use client";

import { useMemo, useState } from "react";
import { Calculator, FileText } from "lucide-react";
import { computeAllStaffMonthSummaries } from "@/lib/attendance";
import { formatDaysCount, formatINR } from "@/lib/format";
import { getStrings } from "@/lib/i18n";
import type {
  HisaabData,
  StaffMonthSummary as StaffMonthSummaryData,
} from "@/types/hisaab";
import { SalarySlipModal } from "./SalarySlipModal";

interface StaffMonthSummaryProps {
  data: HisaabData;
  monthKey: string;
  daysInMonth: number;
  onSelectStaffCalendar: (staffId: string) => void;
}

export function StaffMonthSummary({
  data,
  monthKey,
  daysInMonth,
  onSelectStaffCalendar,
}: StaffMonthSummaryProps) {
  const t = getStrings(data.language);
  const [slipSummary, setSlipSummary] =
    useState<StaffMonthSummaryData | null>(null);

  const summaries = useMemo(
    () => computeAllStaffMonthSummaries(data, monthKey),
    [data, monthKey]
  );

  const totalPayable = useMemo(
    () =>
      summaries.reduce((sum, item) => sum + (item.payableAmount ?? 0), 0),
    [summaries]
  );

  const hasAnyFinancials = summaries.some(
    (item) => item.payableAmount !== null
  );

  return (
    <div className="space-y-3">
      {/* Total Payable Hero Card */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              {t.totalPayableSalary}
            </p>
            <p className="mt-1 text-3xl font-extrabold text-emerald-400">
              {hasAnyFinancials
                ? formatINR(Math.round(totalPayable * 100) / 100)
                : "—"}
            </p>
          </div>
          <div className="rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-right">
            <p className="text-xs font-bold text-white">{daysInMonth} din</p>
            <p className="text-[10px] text-slate-400">{t.daysInMonth}</p>
          </div>
        </div>

        <div className="mt-3 flex items-start gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-[11px] text-slate-400">
          <Calculator className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
          <span>{t.summaryFormulaHint(daysInMonth)}</span>
        </div>
      </div>

      {/* Staff Summary Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/90">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                <th className="sticky left-0 z-10 bg-slate-900 px-3 py-3">
                  {t.slipStaff}
                </th>
                <th className="px-2 py-3 text-center text-emerald-400">P</th>
                <th className="px-2 py-3 text-center text-amber-400">½</th>
                <th className="px-2 py-3 text-center text-rose-400">A</th>
                <th className="px-2 py-3 text-center text-sky-400">L</th>
                <th className="px-2 py-3 text-center text-purple-400">H</th>
                <th className="px-2 py-3 text-center text-white">Days</th>
                <th className="px-2 py-3 text-right text-slate-300">
                  {t.earnedCol}
                </th>
                <th className="px-2 py-3 text-right text-sky-300">
                  {t.otBonusCol}
                </th>
                <th className="px-2 py-3 text-right text-rose-300">
                  {t.advanceCol}
                </th>
                <th className="px-3 py-3 text-right text-emerald-300">
                  {t.payableCol}
                </th>
                <th className="px-2 py-3 text-center">Slip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {summaries.map((row) => (
                <tr
                  key={row.staffId}
                  onClick={() => onSelectStaffCalendar(row.staffId)}
                  className="cursor-pointer transition hover:bg-slate-800/50 active:bg-slate-800"
                >
                  <td className="sticky left-0 z-10 bg-slate-900/95 px-3 py-3">
                    <p className="max-w-[105px] truncate font-bold text-white">
                      {row.staffName}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {row.monthlySalary !== null
                        ? `${formatINR(row.monthlySalary)}/mo`
                        : t.noSalarySet}
                    </p>
                  </td>
                  <td className="px-2 py-3 text-center font-bold text-emerald-300">
                    {row.present}
                  </td>
                  <td className="px-2 py-3 text-center font-bold text-amber-300">
                    {row.halfDay}
                  </td>
                  <td className="px-2 py-3 text-center font-bold text-rose-300">
                    {row.absent}
                  </td>
                  <td className="px-2 py-3 text-center font-bold text-sky-300">
                    {row.leave}
                  </td>
                  <td className="px-2 py-3 text-center font-bold text-purple-300">
                    {row.holiday}
                  </td>
                  <td className="px-2 py-3 text-center font-extrabold text-white">
                    {formatDaysCount(row.workingDays)}
                  </td>
                  <td className="px-2 py-3 text-right text-slate-300">
                    {row.earnedSalary !== null
                      ? formatINR(row.earnedSalary)
                      : "—"}
                  </td>
                  <td className="px-2 py-3 text-right text-sky-300">
                    {row.overtimeTotal + row.bonusTotal > 0
                      ? `+${formatINR(row.overtimeTotal + row.bonusTotal)}`
                      : "—"}
                  </td>
                  <td className="px-2 py-3 text-right text-rose-300">
                    {row.advanceTotal > 0 ? `-${formatINR(row.advanceTotal)}` : "—"}
                  </td>
                  <td className="px-3 py-3 text-right font-extrabold text-emerald-400">
                    {row.payableAmount !== null
                      ? formatINR(row.payableAmount)
                      : "—"}
                  </td>
                  <td
                    className="px-2 py-3 text-center"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSlipSummary(row);
                    }}
                  >
                    <button
                      type="button"
                      aria-label={`Salary slip for ${row.staffName}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                    >
                      <FileText className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <p className="px-1 text-center text-[11px] text-slate-500">
        {t.tapRowHint}
      </p>

      {slipSummary && (
        <SalarySlipModal
          ownerName={data.security?.ownerName ?? "Owner"}
          summary={slipSummary}
          language={data.language}
          onClose={() => setSlipSummary(null)}
        />
      )}
    </div>
  );
}
