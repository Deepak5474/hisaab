"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  FileText,
  Gift,
  HandCoins,
  IndianRupee,
  Phone,
  Trash2,
  X,
} from "lucide-react";
import {
  computeStaffMonthSummary,
  formatStaffRateText,
  getStaffRate,
} from "@/lib/attendance";
import {
  formatDaysCount,
  formatFriendlyDate,
  formatINR,
  getTodayKey,
  shiftMonth,
  toMonthKey,
} from "@/lib/format";
import { getStrings } from "@/lib/i18n";
import {
  AdvanceRecord,
  AppLanguage,
  AppTheme,
  AttendanceRecord,
  BonusRecord,
  OvertimeRecord,
  StaffMember,
} from "@/types/hisaab";
import { MonthNavigator } from "./MonthNavigator";
import { SalarySlipModal } from "./SalarySlipModal";

interface StaffDetailViewProps {
  ownerName: string;
  businessName?: string;
  member: StaffMember;
  attendanceRecords: Record<string, AttendanceRecord> | undefined;
  advances: AdvanceRecord[];
  overtimeEntries: OvertimeRecord[];
  bonusEntries: BonusRecord[];
  language: AppLanguage;
  theme: AppTheme;
  onBack: () => void;
  onViewCalendar: () => void;
  onAddAdvance: (payload: {
    staffId: string;
    amount: number;
    date: string;
    note?: string;
  }) => void;
  onDeleteAdvance: (id: string) => void;
  onAddOvertime: (payload: {
    staffId: string;
    hours: number;
    ratePerHour: number;
    date: string;
    note?: string;
  }) => void;
  onDeleteOvertime: (id: string) => void;
  onAddBonus: (payload: {
    staffId: string;
    amount: number;
    date: string;
    note?: string;
  }) => void;
  onDeleteBonus: (id: string) => void;
  onRequireAdmin: (reason: string, action: () => void) => void;
}

export function StaffDetailView({
  ownerName,
  businessName,
  member,
  attendanceRecords,
  advances,
  overtimeEntries,
  bonusEntries,
  language,
  theme,
  onBack,
  onViewCalendar,
  onAddAdvance,
  onDeleteAdvance,
  onAddOvertime,
  onDeleteOvertime,
  onAddBonus,
  onDeleteBonus,
  onRequireAdmin,
}: StaffDetailViewProps) {
  const t = getStrings(language);
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [monthIndex, setMonthIndex] = useState(now.getMonth());
  const monthKey = toMonthKey(year, monthIndex);

  const [modalType, setModalType] = useState<
    "advance" | "overtime" | "bonus" | null
  >(null);
  const [showSlipModal, setShowSlipModal] = useState(false);

  const [amountInput, setAmountInput] = useState("");
  const [hoursInput, setHoursInput] = useState("");
  const [rateInput, setRateInput] = useState("");
  const [dateInput, setDateInput] = useState(getTodayKey());
  const [noteInput, setNoteInput] = useState("");
  const [formError, setFormError] = useState("");

  const staffAdvancesAll = useMemo(
    () =>
      advances
        .filter((a) => a.staffId === member.id)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [advances, member.id]
  );

  const monthOvertime = useMemo(
    () =>
      overtimeEntries
        .filter(
          (o) => o.staffId === member.id && o.date.startsWith(monthKey)
        )
        .sort((a, b) => b.date.localeCompare(a.date)),
    [overtimeEntries, member.id, monthKey]
  );

  const monthBonuses = useMemo(
    () =>
      bonusEntries
        .filter(
          (b) => b.staffId === member.id && b.date.startsWith(monthKey)
        )
        .sort((a, b) => b.date.localeCompare(a.date)),
    [bonusEntries, member.id, monthKey]
  );

  const summary = useMemo(
    () =>
      computeStaffMonthSummary(
        member,
        attendanceRecords,
        monthKey,
        advances,
        overtimeEntries,
        bonusEntries
      ),
    [
      member,
      attendanceRecords,
      monthKey,
      advances,
      overtimeEntries,
      bonusEntries,
    ]
  );

  const openModal = (type: "advance" | "overtime" | "bonus") => {
    setModalType(type);
    setAmountInput("");
    setHoursInput("");
    setRateInput(
      member.overtimeRate !== null && member.overtimeRate !== undefined
        ? String(member.overtimeRate)
        : ""
    );
    setDateInput(getTodayKey());
    setNoteInput("");
    setFormError("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dateInput) {
      setFormError("Date chunein.");
      return;
    }

    if (modalType === "advance") {
      const amount = Number(amountInput);
      if (!Number.isFinite(amount) || amount <= 0) {
        setFormError("Sahi advance amount daalein.");
        return;
      }
      onAddAdvance({
        staffId: member.id,
        amount: Math.round(amount * 100) / 100,
        date: dateInput,
        note: noteInput.trim() || undefined,
      });
    } else if (modalType === "overtime") {
      const hours = Number(hoursInput);
      const rate = Number(rateInput);
      if (!Number.isFinite(hours) || hours <= 0) {
        setFormError("Sahi overtime hours daalein.");
        return;
      }
      if (!Number.isFinite(rate) || rate <= 0) {
        setFormError("Sahi rate per hour daalein.");
        return;
      }
      onAddOvertime({
        staffId: member.id,
        hours: Math.round(hours * 100) / 100,
        ratePerHour: Math.round(rate * 100) / 100,
        date: dateInput,
        note: noteInput.trim() || undefined,
      });
    } else if (modalType === "bonus") {
      const amount = Number(amountInput);
      if (!Number.isFinite(amount) || amount <= 0) {
        setFormError("Sahi bonus amount daalein.");
        return;
      }
      onAddBonus({
        staffId: member.id,
        amount: Math.round(amount * 100) / 100,
        date: dateInput,
        note: noteInput.trim() || undefined,
      });
    }

    setModalType(null);
  };

  const handleShiftMonth = (delta: number) => {
    const next = shiftMonth(year, monthIndex, delta);
    setYear(next.year);
    setMonthIndex(next.monthIndex);
  };

  const otPreview =
    Number(hoursInput) > 0 && Number(rateInput) > 0
      ? Math.round(Number(hoursInput) * Number(rateInput) * 100) / 100
      : 0;

  return (
    <div className="space-y-4">
      {/* Top Staff Header */}
      <div className="h-glass-surface flex items-center justify-between gap-2 p-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label={t.backToStaffList}
            className="h-subtle flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border text-[var(--h-text)]"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <h2 className="truncate text-base font-extrabold text-[var(--h-text)]">
              {member.name}
            </h2>
            <div className="flex flex-wrap items-center gap-x-2.5 text-xs text-[var(--h-muted)]">
              {member.mobile && (
                <span className="flex items-center gap-1">
                  <Phone className="h-3 w-3" />
                  {member.mobile}
                </span>
              )}
              <span>
                {formatStaffRateText(
                  member.salaryType,
                  getStaffRate(member),
                  language
                )}
              </span>
              {member.overtimeRate ? (
                <span className="text-[var(--h-info-text)]">
                  OT: {formatINR(member.overtimeRate)}/hr
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onViewCalendar}
          className="h-subtle flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold text-[var(--h-accent-text)]"
        >
          <CalendarDays className="h-4 w-4" />
          {t.viewCalendar}
        </button>
      </div>

      {/* Month Switcher */}
      <MonthNavigator
        year={year}
        monthIndex={monthIndex}
        onPrev={() => handleShiftMonth(-1)}
        onNext={() => handleShiftMonth(1)}
      />

      {/* Quick Action Buttons */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => openModal("advance")}
          style={{
            backgroundColor: "var(--h-danger-soft)",
            borderColor: "var(--h-danger-border)",
            color: "var(--h-danger-text)",
          }}
          className="flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-2xl border px-2 py-2 text-xs font-extrabold transition active:scale-95"
        >
          <HandCoins className="h-4 w-4" />
          <span>{t.advanceGivenBtn}</span>
        </button>

        <button
          type="button"
          onClick={() => openModal("overtime")}
          style={{
            backgroundColor: "var(--h-info-soft)",
            borderColor: "var(--h-info-border)",
            color: "var(--h-info-text)",
          }}
          className="flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-2xl border px-2 py-2 text-xs font-extrabold transition active:scale-95"
        >
          <Clock className="h-4 w-4" />
          <span>{t.addOvertimeBtn}</span>
        </button>

        <button
          type="button"
          onClick={() => openModal("bonus")}
          className="h-accent-pill flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 text-xs font-extrabold transition active:scale-95"
        >
          <Gift className="h-4 w-4" />
          <span>{t.addBonusBtn}</span>
        </button>
      </div>

      {/* Month Salary & Settlement Summary */}
      <div className="h-glass-surface space-y-3 p-4">
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="h-subtle rounded-xl border p-2.5">
            <p className="text-[var(--h-muted)]">{t.slipEarnedSalary}</p>
            <p className="mt-0.5 text-base font-extrabold text-[var(--h-text)]">
              {summary.earnedSalary !== null
                ? formatINR(summary.earnedSalary)
                : "—"}
            </p>
            <p className="text-[10px] text-[var(--h-muted)]">
              {formatDaysCount(summary.workingDays)} / {summary.daysInMonth} din
            </p>
          </div>
          <div className="h-subtle rounded-xl border p-2.5">
            <p className="text-[var(--h-muted)]">{t.slipFinalPayable}</p>
            <p className="mt-0.5 text-lg font-black text-[var(--h-accent-text)]">
              {summary.payableAmount !== null
                ? formatINR(summary.payableAmount)
                : "—"}
            </p>
            <p className="text-[10px] text-[var(--h-muted)]">
              OT +{formatINR(summary.overtimeTotal)} • Bonus +
              {formatINR(summary.bonusTotal)} • Adv −
              {formatINR(summary.advanceTotal)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowSlipModal(true)}
          className="h-accent-btn flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-sm font-extrabold transition active:scale-[0.98]"
        >
          <FileText className="h-4 w-4" />
          {t.salarySlipBtn}
        </button>
      </div>

      {/* Overtime & Bonus List */}
      <div className="h-glass-surface space-y-2.5 p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[var(--h-text)]">
            {t.overtimeBonusTitle}
          </h3>
          <span className="text-xs font-bold text-[var(--h-info-text)]">
            +{formatINR(summary.overtimeTotal + summary.bonusTotal)}
          </span>
        </div>

        {monthOvertime.length === 0 && monthBonuses.length === 0 ? (
          <p className="py-2 text-xs text-[var(--h-muted)]">
            {t.noOtBonusEntries}
          </p>
        ) : (
          <div className="divide-y divide-[var(--h-border)]">
            {monthOvertime.map((ot) => (
              <div
                key={ot.id}
                className="flex items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-bold text-[var(--h-info-text)]">
                    Overtime • {formatDaysCount(ot.hours)} hr ×{" "}
                    {formatINR(ot.ratePerHour)}
                  </p>
                  <p className="text-[11px] text-[var(--h-muted)]">
                    {formatFriendlyDate(ot.date)}
                    {ot.note ? ` • ${ot.note}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-extrabold text-[var(--h-text)]">
                    +{formatINR(ot.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onRequireAdmin(
                        "Overtime entry delete karne ke liye Admin PIN daalein",
                        () => onDeleteOvertime(ot.id)
                      )
                    }
                    style={{
                      backgroundColor: "var(--h-danger-soft)",
                      borderColor: "var(--h-danger-border)",
                      color: "var(--h-danger-text)",
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}

            {monthBonuses.map((bon) => (
              <div
                key={bon.id}
                className="flex items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-bold text-[var(--h-accent-text)]">Bonus</p>
                  <p className="text-[11px] text-[var(--h-muted)]">
                    {formatFriendlyDate(bon.date)}
                    {bon.note ? ` • ${bon.note}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-extrabold text-[var(--h-text)]">
                    +{formatINR(bon.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onRequireAdmin(
                        "Bonus entry delete karne ke liye Admin PIN daalein",
                        () => onDeleteBonus(bon.id)
                      )
                    }
                    style={{
                      backgroundColor: "var(--h-danger-soft)",
                      borderColor: "var(--h-danger-border)",
                      color: "var(--h-danger-text)",
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Advance / Udhaar Section */}
      <div className="h-glass-surface space-y-2.5 p-4">
        <div className="flex items-center justify-between border-b border-[var(--h-border)] pb-2.5">
          <div>
            <h3 className="text-sm font-bold text-[var(--h-text)]">
              {t.advanceHistoryTitle}
            </h3>
            <p className="text-[11px] text-[var(--h-muted)]">
              {t.monthAdvanceTotal}
            </p>
          </div>
          <span className="text-lg font-extrabold text-[var(--h-danger-text)]">
            {formatINR(summary.advanceTotal)}
          </span>
        </div>

        {staffAdvancesAll.length === 0 ? (
          <p className="py-2 text-xs text-[var(--h-muted)]">
            {t.noAdvanceHistory}
          </p>
        ) : (
          <div className="divide-y divide-[var(--h-border)]">
            {staffAdvancesAll.map((adv) => {
              const isSelectedMonth = adv.date.startsWith(monthKey);
              return (
                <div
                  key={adv.id}
                  className="flex items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[var(--h-text)]">
                        {formatFriendlyDate(adv.date)} ({adv.date})
                      </span>
                      {isSelectedMonth && (
                        <span
                          style={{
                            backgroundColor: "var(--h-danger-soft)",
                            color: "var(--h-danger-text)",
                          }}
                          className="rounded px-1.5 py-0.5 text-[10px] font-bold"
                        >
                          {monthKey}
                        </span>
                      )}
                    </div>
                    {adv.note && (
                      <p className="mt-0.5 truncate text-[11px] text-[var(--h-muted)]">
                        {adv.note}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-extrabold text-[var(--h-danger-text)]">
                      {formatINR(adv.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onRequireAdmin(
                          "Advance entry delete karne ke liye Admin PIN daalein",
                          () => onDeleteAdvance(adv.id)
                        )
                      }
                      aria-label="Delete advance"
                      style={{
                        backgroundColor: "var(--h-danger-soft)",
                        borderColor: "var(--h-danger-border)",
                        color: "var(--h-danger-text)",
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Advance / Overtime / Bonus Modal */}
      {modalType && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setModalType(null)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="h-glass-modal h-animate-modal w-full max-w-md rounded-t-3xl p-5 pb-7 sm:rounded-3xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-[var(--h-accent-text)]">
                  {member.name}
                </p>
                <h3 className="text-lg font-bold text-[var(--h-text)]">
                  {modalType === "advance"
                    ? t.advanceGivenBtn
                    : modalType === "overtime"
                    ? t.addOvertimeBtn
                    : t.addBonusBtn}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalType(null)}
                className="h-subtle flex h-10 w-10 items-center justify-center rounded-xl border text-[var(--h-text-2)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {modalType === "overtime" ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[var(--h-text-2)]">
                      {t.hoursLabel}
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.25"
                      min="0"
                      value={hoursInput}
                      onChange={(e) => {
                        setHoursInput(e.target.value);
                        setFormError("");
                      }}
                      placeholder="2.5"
                      autoFocus
                      className="h-input w-full rounded-xl px-3 py-3 text-lg font-extrabold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[var(--h-text-2)]">
                      {t.ratePerHourLabel}
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="1"
                      min="0"
                      value={rateInput}
                      onChange={(e) => {
                        setRateInput(e.target.value);
                        setFormError("");
                      }}
                      placeholder="100"
                      className="h-input w-full rounded-xl px-3 py-3 text-lg font-extrabold"
                    />
                  </div>
                </div>
                {otPreview > 0 && (
                  <p
                    style={{
                      backgroundColor: "var(--h-info-soft)",
                      borderColor: "var(--h-info-border)",
                      color: "var(--h-info-text)",
                    }}
                    className="rounded-xl border px-3 py-2 text-xs font-bold"
                  >
                    Total Overtime: {formatINR(otPreview)}
                  </p>
                )}
              </div>
            ) : (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--h-text-2)]">
                  {modalType === "bonus" ? t.bonusAmountLabel : "Amount (₹)"}
                </label>
                <div className="relative">
                  <IndianRupee className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--h-accent-text)]" />
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    value={amountInput}
                    onChange={(e) => {
                      setAmountInput(e.target.value);
                      setFormError("");
                    }}
                    placeholder="0"
                    autoFocus
                    className="h-input w-full rounded-2xl py-3.5 pl-10 pr-4 text-2xl font-extrabold"
                  />
                </div>
              </div>
            )}

            <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--h-text-2)]">
                  Date
                </label>
                <input
                  type="date"
                  value={dateInput}
                  onChange={(e) => setDateInput(e.target.value)}
                  className="h-input w-full rounded-xl px-3 py-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--h-text-2)]">
                  {t.noteOptional}
                </label>
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Optional note..."
                  maxLength={100}
                  className="h-input w-full rounded-xl px-3 py-3 text-sm"
                />
              </div>
            </div>

            {formError && (
              <p className="mt-3 text-xs font-semibold text-[var(--h-danger-text)]">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="h-accent-btn mt-5 flex h-12 w-full items-center justify-center rounded-2xl text-base font-extrabold transition active:scale-95"
            >
              {t.saveBtn}
            </button>
          </form>
        </div>
      )}

      {/* Salary Slip Modal */}
      {showSlipModal && (
        <SalarySlipModal
          ownerName={ownerName}
          businessName={businessName}
          summary={summary}
          language={language}
          theme={theme}
          onClose={() => setShowSlipModal(false)}
        />
      )}
    </div>
  );
}
