"use client";

import { useState } from "react";
import { Download, Share2, X } from "lucide-react";
import { formatDaysCount, formatINR, getMonthLabelFromKey } from "@/lib/format";
import { getStrings } from "@/lib/i18n";
import {
  buildSalarySlipText,
  formatWhatsAppUrl,
  renderSalarySlipPng,
} from "@/lib/salarySlip";
import { AppLanguage, StaffMonthSummary } from "@/types/hisaab";

interface SalarySlipModalProps {
  ownerName: string;
  summary: StaffMonthSummary;
  language: AppLanguage;
  onClose: () => void;
}

export function SalarySlipModal({
  ownerName,
  summary,
  language,
  onClose,
}: SalarySlipModalProps) {
  const [busyAction, setBusyAction] = useState<"share" | "download" | null>(
    null
  );
  const [statusMsg, setStatusMsg] = useState("");
  const t = getStrings(language);
  const monthLabel = getMonthLabelFromKey(summary.monthKey);

  const safeSlug = summary.staffName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const fileName = `hisaab-slip-${safeSlug || "staff"}-${summary.monthKey}.png`;

  const handleDownload = async () => {
    setBusyAction("download");
    setStatusMsg("");
    try {
      const blob = await renderSalarySlipPng({ ownerName, summary, language });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setStatusMsg(
        language === "hindi"
          ? "सैलरी स्लिप इमेज डाउनलोड हो गई!"
          : "Salary slip image download ho gayi!"
      );
    } catch {
      setStatusMsg(
        language === "hindi"
          ? "इमेज डाउनलोड नहीं हो पाई।"
          : "Image download nahi ho payi."
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleWhatsAppShare = async () => {
    setBusyAction("share");
    setStatusMsg("");
    const slipText = buildSalarySlipText({ ownerName, summary, language });

    try {
      const blob = await renderSalarySlipPng({ ownerName, summary, language });
      const file = new File([blob], fileName, { type: "image/png" });

      if (
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: `${summary.staffName} - ${monthLabel} ${t.slipHeading}`,
          text: slipText,
        });
        return;
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        setBusyAction(null);
        return;
      }
      // Fall through to WhatsApp text link when share sheet is unsupported
    } finally {
      setBusyAction(null);
    }

    const waUrl = formatWhatsAppUrl(summary.mobile, slipText);
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-slate-800 bg-slate-900 p-5 pb-7 shadow-2xl sm:rounded-3xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-emerald-400">
              {monthLabel}
            </p>
            <h3 className="text-lg font-extrabold text-white">
              {t.slipHeading} • {summary.staffName}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-slate-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Visual Salary Slip Card */}
        <div className="overflow-hidden rounded-2xl border border-slate-700 bg-slate-950">
          <div className="bg-emerald-500 px-4 py-3 text-slate-950">
            <p className="text-base font-black">₹ Hisaab • {t.slipHeading}</p>
            <p className="text-xs font-bold">{monthLabel}</p>
          </div>

          <div className="space-y-3 p-4">
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-900 p-3 text-xs">
              <div>
                <p className="text-slate-400">{t.slipOwner}</p>
                <p className="font-bold text-white">{ownerName}</p>
              </div>
              <div>
                <p className="text-slate-400">{t.slipStaff}</p>
                <p className="font-bold text-white">{summary.staffName}</p>
                {summary.mobile && (
                  <p className="text-[11px] text-slate-400">{summary.mobile}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-center text-xs">
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2">
                <p className="font-extrabold text-emerald-400">
                  {summary.present}
                </p>
                <p className="text-[10px] text-slate-400">{t.slipPresent}</p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2">
                <p className="font-extrabold text-amber-400">
                  {summary.halfDay}
                </p>
                <p className="text-[10px] text-slate-400">{t.slipHalfDay}</p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2">
                <p className="font-extrabold text-rose-400">{summary.absent}</p>
                <p className="text-[10px] text-slate-400">{t.slipAbsent}</p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2">
                <p className="font-extrabold text-sky-400">{summary.leave}</p>
                <p className="text-[10px] text-slate-400">{t.slipLeave}</p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2">
                <p className="font-extrabold text-purple-400">
                  {summary.holiday}
                </p>
                <p className="text-[10px] text-slate-400">{t.slipHoliday}</p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2">
                <p className="font-extrabold text-white">
                  {formatDaysCount(summary.workingDays)}/{summary.daysInMonth}
                </p>
                <p className="text-[10px] text-slate-400">
                  {t.slipWorkingDays}
                </p>
              </div>
            </div>

            <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900/60 px-3 text-xs">
              <div className="flex justify-between py-2">
                <span className="text-slate-400">{t.slipMonthlySalary}</span>
                <span className="font-bold text-slate-200">
                  {summary.monthlySalary !== null
                    ? formatINR(summary.monthlySalary)
                    : "—"}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-400">{t.slipEarnedSalary}</span>
                <span className="font-bold text-white">
                  {summary.earnedSalary !== null
                    ? formatINR(summary.earnedSalary)
                    : "—"}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-400">
                  {t.slipOvertime}
                  {summary.overtimeHours > 0
                    ? ` (${formatDaysCount(summary.overtimeHours)} hr)`
                    : ""}
                </span>
                <span className="font-bold text-sky-400">
                  + {formatINR(summary.overtimeTotal)}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-400">{t.slipBonus}</span>
                <span className="font-bold text-emerald-400">
                  + {formatINR(summary.bonusTotal)}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-400">{t.slipAdvanceDeducted}</span>
                <span className="font-bold text-rose-400">
                  - {formatINR(summary.advanceTotal)}
                </span>
              </div>
              <div className="flex items-center justify-between py-3">
                <span className="text-sm font-extrabold text-white">
                  {t.slipFinalPayable}
                </span>
                <span className="text-lg font-black text-emerald-400">
                  {summary.payableAmount !== null
                    ? formatINR(summary.payableAmount)
                    : "—"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {statusMsg && (
          <p className="mt-3 text-center text-xs font-semibold text-emerald-300">
            {statusMsg}
          </p>
        )}

        <div className="mt-4 flex gap-2.5">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={handleDownload}
            className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-800 px-4 text-sm font-bold text-white transition active:scale-95 disabled:opacity-50"
          >
            <Download className="h-4 w-4 text-emerald-400" />
            {t.downloadImageBtn}
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={handleWhatsAppShare}
            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-950/50 transition active:scale-95 hover:bg-emerald-400 disabled:opacity-50"
          >
            <Share2 className="h-4 w-4" />
            {t.sendWhatsAppBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
