"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Download, Share2, X } from "lucide-react";
import { formatStaffRateText } from "@/lib/attendance";
import { formatDaysCount, formatINR, getMonthLabelFromKey } from "@/lib/format";
import { getStrings } from "@/lib/i18n";
import {
  buildSalarySlipText,
  formatWhatsAppUrl,
  renderSalarySlipPng,
} from "@/lib/salarySlip";
import { getStatusThemeClasses } from "@/lib/themes";
import { AppLanguage, AppTheme, StaffMonthSummary } from "@/types/hisaab";

interface SalarySlipModalProps {
  ownerName: string;
  businessName?: string;
  summary: StaffMonthSummary;
  language: AppLanguage;
  theme: AppTheme;
  onClose: () => void;
}

export function SalarySlipModal({
  ownerName,
  businessName,
  summary,
  language,
  theme,
  onClose,
}: SalarySlipModalProps) {
  const [mounted, setMounted] = useState(false);
  const [busyAction, setBusyAction] = useState<"share" | "download" | null>(
    null
  );
  const [statusMsg, setStatusMsg] = useState("");
  const t = getStrings(language);
  const monthLabel = getMonthLabelFromKey(summary.monthKey);

  useEffect(() => {
    setMounted(true);

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const safeSlug = summary.staffName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const fileName = `hisaab-slip-${safeSlug || "staff"}-${summary.monthKey}.png`;

  const pCls = getStatusThemeClasses("present", theme);
  const hdCls = getStatusThemeClasses("half_day", theme);
  const aCls = getStatusThemeClasses("absent", theme);
  const lCls = getStatusThemeClasses("leave", theme);
  const hCls = getStatusThemeClasses("holiday", theme);

  const handleDownload = async () => {
    setBusyAction("download");
    setStatusMsg("");
    try {
      const blob = await renderSalarySlipPng({
        ownerName,
        businessName,
        summary,
        language,
        theme,
      });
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
    const slipText = buildSalarySlipText({
      ownerName,
      businessName,
      summary,
      language,
      theme,
    });

    try {
      const blob = await renderSalarySlipPng({
        ownerName,
        businessName,
        summary,
        language,
        theme,
      });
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
    } finally {
      setBusyAction(null);
    }

    const waUrl = formatWhatsAppUrl(summary.mobile, slipText);
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  if (!mounted) return null;

  const stopTouch = (e: React.TouchEvent) => {
    e.stopPropagation();
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${t.slipHeading} ${summary.staffName}`}
      data-salary-slip-modal="true"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
      onTouchStart={stopTouch}
      onTouchMove={stopTouch}
      onTouchEnd={stopTouch}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="h-glass-modal h-animate-modal flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl"
      >
        {/* Fixed Modal Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--h-border)] px-5 py-4">
          <div>
            <p className="text-xs font-semibold text-[var(--h-accent-text)]">
              {monthLabel}
            </p>
            <h3 className="text-lg font-extrabold text-[var(--h-text)]">
              {t.slipHeading} • {summary.staffName}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="h-subtle flex h-10 w-10 items-center justify-center rounded-xl border text-[var(--h-text-2)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Slip Body */}
        <div className="flex-1 touch-pan-y overflow-y-auto overscroll-contain px-5 py-4">
          <div className="h-glass-surface overflow-hidden">
            <div className="h-accent-btn px-4 py-3">
              <p className="text-base font-black">
                {businessName
                  ? `${businessName} • ${t.slipHeading}`
                  : `₹ Hisaab • ${t.slipHeading}`}
              </p>
              <p className="text-xs font-bold opacity-90">{monthLabel}</p>
            </div>

            <div className="space-y-3 p-4">
              <div className="h-subtle grid grid-cols-2 gap-2 rounded-xl border p-3 text-xs">
                <div>
                  <p className="text-[var(--h-muted)]">{t.slipOwner}</p>
                  <p className="font-bold text-[var(--h-text)]">{ownerName}</p>
                  {businessName && (
                    <p className="text-[11px] text-[var(--h-muted)]">
                      {businessName}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-[var(--h-muted)]">{t.slipStaff}</p>
                  <p className="font-bold text-[var(--h-text)]">
                    {summary.staffName}
                  </p>
                  {summary.mobile && (
                    <p className="text-[11px] text-[var(--h-muted)]">
                      {summary.mobile}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-center text-xs">
                <div
                  className={`rounded-lg border p-2 ${pCls.cellBg} ${pCls.cellBorder}`}
                >
                  <p className={`font-extrabold ${pCls.cellText}`}>
                    {summary.present}
                  </p>
                  <p className="text-[10px] text-[var(--h-text-2)]">
                    {t.slipPresent}
                  </p>
                </div>
                <div
                  className={`rounded-lg border p-2 ${hdCls.cellBg} ${hdCls.cellBorder}`}
                >
                  <p className={`font-extrabold ${hdCls.cellText}`}>
                    {summary.halfDay}
                  </p>
                  <p className="text-[10px] text-[var(--h-text-2)]">
                    {t.slipHalfDay}
                  </p>
                </div>
                <div
                  className={`rounded-lg border p-2 ${aCls.cellBg} ${aCls.cellBorder}`}
                >
                  <p className={`font-extrabold ${aCls.cellText}`}>
                    {summary.absent}
                  </p>
                  <p className="text-[10px] text-[var(--h-text-2)]">
                    {t.slipAbsent}
                  </p>
                </div>
                <div
                  className={`rounded-lg border p-2 ${lCls.cellBg} ${lCls.cellBorder}`}
                >
                  <p className={`font-extrabold ${lCls.cellText}`}>
                    {summary.leave}
                  </p>
                  <p className="text-[10px] text-[var(--h-text-2)]">
                    {t.slipLeave}
                  </p>
                </div>
                <div
                  className={`rounded-lg border p-2 ${hCls.cellBg} ${hCls.cellBorder}`}
                >
                  <p className={`font-extrabold ${hCls.cellText}`}>
                    {summary.holiday}
                  </p>
                  <p className="text-[10px] text-[var(--h-text-2)]">
                    {t.slipHoliday}
                  </p>
                </div>
                <div className="h-subtle rounded-lg border p-2">
                  <p className="font-extrabold text-[var(--h-text)]">
                    {formatDaysCount(summary.workingDays)}/{summary.daysInMonth}
                  </p>
                  <p className="text-[10px] text-[var(--h-muted)]">
                    {t.slipWorkingDays}
                  </p>
                </div>
              </div>

              <div className="h-subtle divide-y divide-[var(--h-border)] rounded-xl border px-3 text-xs">
                <div className="flex justify-between py-2">
                  <span className="text-[var(--h-muted)]">
                    {summary.salaryType === "daily"
                      ? t.salaryTypeDaily
                      : t.salaryTypeMonthly}
                  </span>
                  <span className="font-bold text-[var(--h-text-2)]">
                    {summary.salaryRate !== null
                      ? formatStaffRateText(
                          summary.salaryType,
                          summary.salaryRate,
                          language
                        )
                      : "—"}
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-[var(--h-muted)]">
                    {t.slipEarnedSalary}
                  </span>
                  <span className="font-bold text-[var(--h-text)]">
                    {summary.earnedSalary !== null
                      ? formatINR(summary.earnedSalary)
                      : "—"}
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-[var(--h-muted)]">
                    {t.slipOvertime}
                    {summary.overtimeHours > 0
                      ? ` (${formatDaysCount(summary.overtimeHours)} hr)`
                      : ""}
                  </span>
                  <span className="font-bold text-[var(--h-info-text)]">
                    + {formatINR(summary.overtimeTotal)}
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-[var(--h-muted)]">{t.slipBonus}</span>
                  <span className="font-bold text-[var(--h-accent-text)]">
                    + {formatINR(summary.bonusTotal)}
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-[var(--h-muted)]">
                    {t.slipAdvanceDeducted}
                  </span>
                  <span className="font-bold text-[var(--h-danger-text)]">
                    - {formatINR(summary.advanceTotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-sm font-extrabold text-[var(--h-text)]">
                    {t.slipFinalPayable}
                  </span>
                  <span className="text-lg font-black text-[var(--h-accent-text)]">
                    {summary.payableAmount !== null
                      ? formatINR(summary.payableAmount)
                      : "—"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {statusMsg && (
            <p className="mt-3 text-center text-xs font-semibold text-[var(--h-accent-text)]">
              {statusMsg}
            </p>
          )}
        </div>

        {/* Fixed Modal Footer Actions */}
        <div className="flex shrink-0 gap-2.5 border-t border-[var(--h-border)] px-5 py-4">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={handleDownload}
            className="h-subtle flex h-12 items-center justify-center gap-2 rounded-2xl border px-4 text-sm font-bold text-[var(--h-text)] transition active:scale-95 disabled:opacity-50"
          >
            <Download className="h-4 w-4 text-[var(--h-accent-text)]" />
            {t.downloadImageBtn}
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={handleWhatsAppShare}
            className="h-accent-btn flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-extrabold transition active:scale-95 disabled:opacity-50"
          >
            <Share2 className="h-4 w-4" />
            {t.sendWhatsAppBtn}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
