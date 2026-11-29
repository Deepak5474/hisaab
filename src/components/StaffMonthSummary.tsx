"use client";

import { useMemo, useState } from "react";
import { Calculator, FileSpreadsheet, FileText } from "lucide-react";
import {
  computeAllStaffMonthSummaries,
  formatStaffRateText,
} from "@/lib/attendance";
import {
  exportStaffSummaryExcel,
  exportStaffSummaryPdf,
} from "@/lib/exportReports";
import { formatDaysCount, formatINR } from "@/lib/format";
import { getStrings } from "@/lib/i18n";
import { getStatusThemeClasses } from "@/lib/themes";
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
  onSlipOpenChange?: (isOpen: boolean) => void;
}

export function StaffMonthSummary({
  data,
  monthKey,
  daysInMonth,
  onSelectStaffCalendar,
  onSlipOpenChange,
}: StaffMonthSummaryProps) {
  const t = getStrings(data.language);
  const [slipSummary, setSlipSummary] =
    useState<StaffMonthSummaryData | null>(null);
  const [exporting, setExporting] = useState<"excel" | "pdf" | null>(null);
  const [exportStatus, setExportStatus] = useState("");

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

  const pCls = getStatusThemeClasses("present", data.theme);
  const hdCls = getStatusThemeClasses("half_day", data.theme);
  const aCls = getStatusThemeClasses("absent", data.theme);
  const lCls = getStatusThemeClasses("leave", data.theme);
  const hCls = getStatusThemeClasses("holiday", data.theme);

  const handleExcelExport = async () => {
    setExporting("excel");
    setExportStatus("");
    try {
      const res = await exportStaffSummaryExcel(data, monthKey);
      if (res === "downloaded") {
        setExportStatus("Excel (.xlsx) download ho gayi!");
      }
    } catch {
      setExportStatus("Excel export nahi ho paya.");
    } finally {
      setExporting(null);
    }
  };

  const handlePdfExport = async () => {
    setExporting("pdf");
    setExportStatus("");
    try {
      const res = await exportStaffSummaryPdf(data, monthKey);
      if (res === "downloaded") {
        setExportStatus("PDF report download ho gaya!");
      }
    } catch {
      setExportStatus("PDF export nahi ho paya.");
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="space-y-3">
      {/* Total Payable Hero Card + Excel / PDF Buttons */}
      <div className="h-glass-surface p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--h-muted)]">
              {t.totalPayableSalary}
            </p>
            <p className="mt-1 text-3xl font-extrabold text-[var(--h-accent-text)]">
              {hasAnyFinancials
                ? formatINR(Math.round(totalPayable * 100) / 100)
                : "—"}
            </p>
          </div>
          <div className="h-subtle rounded-xl border px-3 py-1.5 text-right">
            <p className="text-xs font-bold text-[var(--h-text)]">
              {daysInMonth} din
            </p>
            <p className="text-[10px] text-[var(--h-muted)]">
              {t.daysInMonth}
            </p>
          </div>
        </div>

        <div className="h-subtle mt-3 flex items-start gap-2 rounded-xl border px-3 py-2 text-[11px] text-[var(--h-muted)]">
          <Calculator className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--h-accent-text)]" />
          <span>{t.summaryFormulaHint(daysInMonth)}</span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={exporting !== null}
            onClick={handleExcelExport}
            className="h-subtle flex h-11 items-center justify-center gap-2 rounded-xl border text-xs font-extrabold text-[var(--h-text)] transition active:scale-95 disabled:opacity-50"
          >
            <FileSpreadsheet className="h-4 w-4 text-[var(--h-accent-text)]" />
            <span>{exporting === "excel" ? "..." : t.excelBtn}</span>
          </button>

          <button
            type="button"
            disabled={exporting !== null}
            onClick={handlePdfExport}
            className="h-accent-btn flex h-11 items-center justify-center gap-2 rounded-xl text-xs font-extrabold transition active:scale-95 disabled:opacity-50"
          >
            <FileText className="h-4 w-4" />
            <span>{exporting === "pdf" ? "..." : t.pdfBtn}</span>
          </button>
        </div>

        {exportStatus && (
          <p className="mt-2 text-center text-[11px] font-semibold text-[var(--h-accent-text)]">
            {exportStatus}
          </p>
        )}
      </div>

      {/* Staff Summary Table */}
      <div className="h-glass-surface overflow-hidden">
        <div data-hscroll="true" className="overflow-x-auto">
          <table className="w-full min-w-[620px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--h-border)] text-[11px] font-bold uppercase tracking-wide text-[var(--h-muted)]">
                <th
                  style={{ backgroundColor: "var(--h-card-solid)" }}
                  className="sticky left-0 z-10 px-3 py-3"
                >
                  {t.slipStaff}
                </th>
                <th className={`px-2 py-3 text-center ${pCls.cellText}`}>P</th>
                <th className={`px-2 py-3 text-center ${hdCls.cellText}`}>½</th>
                <th className={`px-2 py-3 text-center ${aCls.cellText}`}>A</th>
                <th className={`px-2 py-3 text-center ${lCls.cellText}`}>L</th>
                <th className={`px-2 py-3 text-center ${hCls.cellText}`}>H</th>
                <th className="px-2 py-3 text-center text-[var(--h-text)]">
                  Days
                </th>
                <th className="px-2 py-3 text-right text-[var(--h-text-2)]">
                  {t.earnedCol}
                </th>
                <th className="px-2 py-3 text-right text-[var(--h-info-text)]">
                  {t.otBonusCol}
                </th>
                <th className="px-2 py-3 text-right text-[var(--h-danger-text)]">
                  {t.advanceCol}
                </th>
                <th className="px-3 py-3 text-right text-[var(--h-accent-text)]">
                  {t.payableCol}
                </th>
                <th className="px-2 py-3 text-center">Slip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--h-border)]">
              {summaries.map((row) => (
                <tr
                  key={row.staffId}
                  onClick={() => onSelectStaffCalendar(row.staffId)}
                  className="cursor-pointer transition hover:opacity-90"
                >
                  <td
                    style={{ backgroundColor: "var(--h-card-solid)" }}
                    className="sticky left-0 z-10 px-3 py-3"
                  >
                    <p className="max-w-[115px] truncate font-bold text-[var(--h-text)]">
                      {row.staffName}
                    </p>
                    <p className="text-[10px] text-[var(--h-muted)]">
                      {formatStaffRateText(
                        row.salaryType,
                        row.salaryRate,
                        data.language
                      )}
                    </p>
                  </td>
                  <td
                    className={`px-2 py-3 text-center font-bold ${pCls.cellText}`}
                  >
                    {row.present}
                  </td>
                  <td
                    className={`px-2 py-3 text-center font-bold ${hdCls.cellText}`}
                  >
                    {row.halfDay}
                  </td>
                  <td
                    className={`px-2 py-3 text-center font-bold ${aCls.cellText}`}
                  >
                    {row.absent}
                  </td>
                  <td
                    className={`px-2 py-3 text-center font-bold ${lCls.cellText}`}
                  >
                    {row.leave}
                  </td>
                  <td
                    className={`px-2 py-3 text-center font-bold ${hCls.cellText}`}
                  >
                    {row.holiday}
                  </td>
                  <td className="px-2 py-3 text-center font-extrabold text-[var(--h-text)]">
                    {formatDaysCount(row.workingDays)}
                  </td>
                  <td className="px-2 py-3 text-right text-[var(--h-text-2)]">
                    {row.earnedSalary !== null
                      ? formatINR(row.earnedSalary)
                      : "—"}
                  </td>
                  <td className="px-2 py-3 text-right text-[var(--h-info-text)]">
                    {row.overtimeTotal + row.bonusTotal > 0
                      ? `+${formatINR(row.overtimeTotal + row.bonusTotal)}`
                      : "—"}
                  </td>
                  <td className="px-2 py-3 text-right text-[var(--h-danger-text)]">
                    {row.advanceTotal > 0
                      ? `-${formatINR(row.advanceTotal)}`
                      : "—"}
                  </td>
                  <td className="px-3 py-3 text-right font-extrabold text-[var(--h-accent-text)]">
                    {row.payableAmount !== null
                      ? formatINR(row.payableAmount)
                      : "—"}
                  </td>
                  <td
                    className="px-2 py-3 text-center"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSlipSummary(row);
                      onSlipOpenChange?.(true);
                    }}
                  >
                    <button
                      type="button"
                      aria-label={`Salary slip for ${row.staffName}`}
                      className="h-accent-pill inline-flex h-8 w-8 items-center justify-center rounded-lg"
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

      <p className="px-1 text-center text-[11px] text-[var(--h-muted)]">
        {t.tapRowHint}
      </p>

      {slipSummary && (
        <SalarySlipModal
          ownerName={
            data.profile.ownerName || data.security?.ownerName || "Owner"
          }
          businessName={data.profile.businessName}
          summary={slipSummary}
          language={data.language}
          theme={data.theme}
          onClose={() => {
            setSlipSummary(null);
            onSlipOpenChange?.(false);
          }}
        />
      )}
    </div>
  );
}
