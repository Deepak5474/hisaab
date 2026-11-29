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
import { computeStaffMonthSummary } from "@/lib/attendance";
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
  AttendanceRecord,
  BonusRecord,
  OvertimeRecord,
  StaffMember,
} from "@/types/hisaab";
import { MonthNavigator } from "./MonthNavigator";
import { SalarySlipModal } from "./SalarySlipModal";

interface StaffDetailViewProps {
  ownerName: string;
  member: StaffMember;
  attendanceRecords: Record<string, AttendanceRecord> | undefined;
  advances: AdvanceRecord[];
  overtimeEntries: OvertimeRecord[];
  bonusEntries: BonusRecord[];
  language: AppLanguage;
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
  member,
  attendanceRecords,
  advances,
  overtimeEntries,
  bonusEntries,
  language,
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

  // Advance / Bonus / Overtime form state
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
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label={t.backToStaffList}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <h2 className="truncate text-base font-extrabold text-white">
              {member.name}
            </h2>
            <div className="flex flex-wrap items-center gap-x-2.5 text-xs text-slate-400">
              {member.mobile && (
                <span className="flex items-center gap-1">
                  <Phone className="h-3 w-3" />
                  {member.mobile}
                </span>
              )}
              <span>
                {member.monthlySalary
                  ? `${formatINR(member.monthlySalary)}/${t.perMonth}`
                  : t.noSalarySet}
              </span>
              {member.overtimeRate ? (
                <span className="text-sky-400">
                  OT: {formatINR(member.overtimeRate)}/hr
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onViewCalendar}
          className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 text-xs font-bold text-emerald-400"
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
          className="flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-2xl border border-rose-500/40 bg-rose-500/15 px-2 py-2 text-xs font-extrabold text-rose-200 transition active:scale-95"
        >
          <HandCoins className="h-4 w-4 text-rose-400" />
          <span>{t.advanceGivenBtn}</span>
        </button>

        <button
          type="button"
          onClick={() => openModal("overtime")}
          className="flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-2xl border border-sky-500/40 bg-sky-500/15 px-2 py-2 text-xs font-extrabold text-sky-200 transition active:scale-95"
        >
          <Clock className="h-4 w-4 text-sky-400" />
          <span>{t.addOvertimeBtn}</span>
        </button>

        <button
          type="button"
          onClick={() => openModal("bonus")}
          className="flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-2 py-2 text-xs font-extrabold text-emerald-200 transition active:scale-95"
        >
          <Gift className="h-4 w-4 text-emerald-400" />
          <span>{t.addBonusBtn}</span>
        </button>
      </div>

      {/* Month Salary & Settlement Summary */}
      <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl bg-slate-950/70 p-2.5">
            <p className="text-slate-400">{t.slipEarnedSalary}</p>
            <p className="mt-0.5 text-base font-extrabold text-white">
              {summary.earnedSalary !== null
                ? formatINR(summary.earnedSalary)
                : "—"}
            </p>
            <p className="text-[10px] text-slate-500">
              {formatDaysCount(summary.workingDays)} / {summary.daysInMonth} din
            </p>
          </div>
          <div className="rounded-xl bg-slate-950/70 p-2.5">
            <p className="text-slate-400">{t.slipFinalPayable}</p>
            <p className="mt-0.5 text-lg font-black text-emerald-400">
              {summary.payableAmount !== null
                ? formatINR(summary.payableAmount)
                : "—"}
            </p>
            <p className="text-[10px] text-slate-400">
              OT +{formatINR(summary.overtimeTotal)} • Bonus +
              {formatINR(summary.bonusTotal)} • Adv −
              {formatINR(summary.advanceTotal)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowSlipModal(true)}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-950/50 transition active:scale-[0.98] hover:bg-emerald-400"
        >
          <FileText className="h-4 w-4" />
          {t.salarySlipBtn}
        </button>
      </div>

      {/* Overtime & Bonus List for Selected Month */}
      <div className="space-y-2.5 rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">
            {t.overtimeBonusTitle}
          </h3>
          <span className="text-xs font-bold text-sky-400">
            +{formatINR(summary.overtimeTotal + summary.bonusTotal)}
          </span>
        </div>

        {monthOvertime.length === 0 && monthBonuses.length === 0 ? (
          <p className="py-2 text-xs text-slate-500">{t.noOtBonusEntries}</p>
        ) : (
          <div className="divide-y divide-slate-800">
            {monthOvertime.map((ot) => (
              <div
                key={ot.id}
                className="flex items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-bold text-sky-300">
                    Overtime • {formatDaysCount(ot.hours)} hr ×{" "}
                    {formatINR(ot.ratePerHour)}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {formatFriendlyDate(ot.date)}
                    {ot.note ? ` • ${ot.note}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-extrabold text-white">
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
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-400"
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
                  <p className="font-bold text-emerald-300">Bonus</p>
                  <p className="text-[11px] text-slate-400">
                    {formatFriendlyDate(bon.date)}
                    {bon.note ? ` • ${bon.note}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-extrabold text-white">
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
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Advance / Udhaar Section (Month Total + Full History) */}
      <div className="space-y-2.5 rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
          <div>
            <h3 className="text-sm font-bold text-white">
              {t.advanceHistoryTitle}
            </h3>
            <p className="text-[11px] text-slate-400">{t.monthAdvanceTotal}</p>
          </div>
          <span className="text-lg font-extrabold text-rose-400">
            {formatINR(summary.advanceTotal)}
          </span>
        </div>

        {staffAdvancesAll.length === 0 ? (
          <p className="py-2 text-xs text-slate-500">{t.noAdvanceHistory}</p>
        ) : (
          <div className="divide-y divide-slate-800">
            {staffAdvancesAll.map((adv) => {
              const isSelectedMonth = adv.date.startsWith(monthKey);
              return (
                <div
                  key={adv.id}
                  className="flex items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white">
                        {formatFriendlyDate(adv.date)} ({adv.date})
                      </span>
                      {isSelectedMonth && (
                        <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-300">
                          {monthKey}
                        </span>
                      )}
                    </div>
                    {adv.note && (
                      <p className="mt-0.5 truncate text-[11px] text-slate-400">
                        {adv.note}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-extrabold text-rose-300">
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
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-400"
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
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setModalType(null)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-3xl border border-slate-800 bg-slate-900 p-5 pb-7 shadow-2xl sm:rounded-3xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-emerald-400">
                  {member.name}
                </p>
                <h3 className="text-lg font-bold text-white">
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
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-slate-300"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {modalType === "overtime" ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-300">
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
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-lg font-extrabold text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-300">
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
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-lg font-extrabold text-white"
                    />
                  </div>
                </div>
                {otPreview > 0 && (
                  <p className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs font-bold text-sky-200">
                    Total Overtime: {formatINR(otPreview)}
                  </p>
                )}
              </div>
            ) : (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  {modalType === "bonus" ? t.bonusAmountLabel : "Amount (₹)"}
                </label>
                <div className="relative">
                  <IndianRupee className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-emerald-400" />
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
                    className="w-full rounded-2xl border border-slate-700 bg-slate-950 py-3.5 pl-10 pr-4 text-2xl font-extrabold text-white"
                  />
                </div>
              </div>
            )}

            <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Date
                </label>
                <input
                  type="date"
                  value={dateInput}
                  onChange={(e) => setDateInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  {t.noteOptional}
                </label>
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Optional note..."
                  maxLength={100}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-sm text-white"
                />
              </div>
            </div>

            {formError && (
              <p className="mt-3 text-xs font-semibold text-rose-400">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="mt-5 flex h-12 w-full items-center justify-center rounded-2xl bg-emerald-500 text-base font-extrabold text-slate-950 transition active:scale-95"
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
          summary={summary}
          language={language}
          onClose={() => setShowSlipModal(false)}
        />
      )}
    </div>
  );
}
