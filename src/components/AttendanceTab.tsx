"use client";

import { useMemo, useState } from "react";
import {
  CalendarCheck2,
  CalendarDays,
  Check,
  Lock,
  MessageSquare,
  ShieldCheck,
  TableProperties,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { computeStaffMonthSummary, getDaysInMonth } from "@/lib/attendance";
import {
  ATTENDANCE_STATUS_MAP,
  ATTENDANCE_STATUSES,
  WEEKDAY_LABELS,
} from "@/lib/constants";
import {
  formatDaysCount,
  formatFriendlyDate,
  formatINR,
  getTodayKey,
  pad2,
  shiftMonth,
  toMonthKey,
} from "@/lib/format";
import { getStatusLabel, getStrings } from "@/lib/i18n";
import {
  AttendanceRecord,
  AttendanceStatus,
  HisaabData,
} from "@/types/hisaab";
import { AajKiHaziri } from "./AajKiHaziri";
import { MonthNavigator } from "./MonthNavigator";
import { StaffMonthSummary } from "./StaffMonthSummary";

export type AttendanceSubView = "calendar" | "haziri" | "summary";

interface AttendanceTabProps {
  data: HisaabData;
  selectedStaffId: string;
  onSelectStaff: (staffId: string) => void;
  subView: AttendanceSubView;
  onChangeSubView: (view: AttendanceSubView) => void;
  onSaveDay: (
    staffId: string,
    dateKey: string,
    status: AttendanceStatus,
    note: string
  ) => void;
  onDeleteDay: (staffId: string, dateKey: string) => void;
  isAdminUnlocked: boolean;
  adminSecondsLeft: number;
  onRequireAdmin: (reason: string, action: () => void) => void;
  onLockAdminNow: () => void;
}

function formatCountdown(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function AttendanceTab({
  data,
  selectedStaffId,
  onSelectStaff,
  subView,
  onChangeSubView,
  onSaveDay,
  onDeleteDay,
  isAdminUnlocked,
  adminSecondsLeft,
  onRequireAdmin,
  onLockAdminNow,
}: AttendanceTabProps) {
  const t = getStrings(data.language);
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [monthIndex, setMonthIndex] = useState(now.getMonth());

  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<AttendanceStatus>("present");
  const [draftNote, setDraftNote] = useState("");

  const activeStaff =
    data.staff.find((s) => s.id === selectedStaffId) ?? data.staff[0];
  const activeAttendance: Record<string, AttendanceRecord> =
    (activeStaff && data.staffAttendance[activeStaff.id]) || {};

  const todayKey = getTodayKey();
  const todayRecord = activeAttendance[todayKey];
  const monthKey = toMonthKey(year, monthIndex);
  const daysInMonth = getDaysInMonth(year, monthIndex);
  const isCurrentMonth =
    year === now.getFullYear() && monthIndex === now.getMonth();

  const openDayEditorNow = (dateKey: string) => {
    const existing = activeAttendance[dateKey];
    setEditingDate(dateKey);
    setDraftStatus(existing ? existing.status : "present");
    setDraftNote(existing?.note ?? "");
  };

  const openDayEditor = (dateKey: string) => {
    if (dateKey < todayKey && !isAdminUnlocked) {
      onRequireAdmin(
        `${activeStaff?.name ?? "Staff"} ki past date (${dateKey}) attendance edit karne ke liye Admin PIN daalein`,
        () => openDayEditorNow(dateKey)
      );
      return;
    }
    openDayEditorNow(dateKey);
  };

  const closeDayEditor = () => {
    setEditingDate(null);
  };

  const handleSave = () => {
    if (!editingDate || !activeStaff) return;
    if (editingDate < todayKey && !isAdminUnlocked) {
      onRequireAdmin(
        "Back-date session lock ho gaya hai. Save karne ke liye Admin PIN daalein",
        () => {
          onSaveDay(activeStaff.id, editingDate, draftStatus, draftNote);
          setEditingDate(null);
        }
      );
      return;
    }
    onSaveDay(activeStaff.id, editingDate, draftStatus, draftNote);
    setEditingDate(null);
  };

  const handleClearDay = () => {
    if (!editingDate || !activeStaff) return;
    if (editingDate < todayKey && !isAdminUnlocked) {
      onRequireAdmin(
        "Back-date session lock ho gaya hai. Clear karne ke liye Admin PIN daalein",
        () => {
          onDeleteDay(activeStaff.id, editingDate);
          setEditingDate(null);
        }
      );
      return;
    }
    onDeleteDay(activeStaff.id, editingDate);
    setEditingDate(null);
  };

  const staffSummary = useMemo(() => {
    if (!activeStaff) return null;
    return computeStaffMonthSummary(
      activeStaff,
      activeAttendance,
      monthKey,
      data.advances,
      data.overtimeEntries,
      data.bonusEntries
    );
  }, [
    activeStaff,
    activeAttendance,
    monthKey,
    data.advances,
    data.overtimeEntries,
    data.bonusEntries,
  ]);

  const calendarCells = useMemo(() => {
    const firstDayWeekday = new Date(year, monthIndex, 1).getDay();
    const totalDaysInMonth = getDaysInMonth(year, monthIndex);

    const cells: Array<{ day: number; dateKey: string } | null> = [];
    for (let i = 0; i < firstDayWeekday; i += 1) {
      cells.push(null);
    }
    for (let day = 1; day <= totalDaysInMonth; day += 1) {
      cells.push({
        day,
        dateKey: `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`,
      });
    }
    return cells;
  }, [year, monthIndex]);

  const handleShiftMonth = (delta: number) => {
    const next = shiftMonth(year, monthIndex, delta);
    setYear(next.year);
    setMonthIndex(next.monthIndex);
  };

  const handleJumpToday = () => {
    const d = new Date();
    setYear(d.getFullYear());
    setMonthIndex(d.getMonth());
  };

  const statusCountMap: Record<AttendanceStatus, number> = staffSummary
    ? {
        present: staffSummary.present,
        half_day: staffSummary.halfDay,
        absent: staffSummary.absent,
        leave: staffSummary.leave,
        holiday: staffSummary.holiday,
      }
    : {
        present: 0,
        half_day: 0,
        absent: 0,
        leave: 0,
        holiday: 0,
      };

  return (
    <div className="space-y-4">
      {/* Admin 5-minute Unlock Indicator */}
      {isAdminUnlocked && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-amber-400" />
            <span>
              Back-date edit unlocked:{" "}
              <strong>{formatCountdown(adminSecondsLeft)}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={onLockAdminNow}
            className="flex items-center gap-1 rounded-lg border border-amber-500/40 bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-amber-300"
          >
            <Lock className="h-3 w-3" />
            Lock Now
          </button>
        </div>
      )}

      {/* Sub-view Switcher: Calendar | Aaj ki Haziri | Summary */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-800 bg-slate-900/90 p-1.5">
        <button
          type="button"
          onClick={() => onChangeSubView("calendar")}
          className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition active:scale-95 ${
            subView === "calendar"
              ? "bg-emerald-500 text-slate-950 shadow-sm"
              : "text-slate-300 hover:bg-slate-800"
          }`}
        >
          <CalendarDays className="h-4 w-4" />
          <span>{t.subCalendar}</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeSubView("haziri")}
          className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition active:scale-95 ${
            subView === "haziri"
              ? "bg-emerald-500 text-slate-950 shadow-sm"
              : "text-slate-300 hover:bg-slate-800"
          }`}
        >
          <UserCheck className="h-4 w-4" />
          <span>{t.subHaziri}</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeSubView("summary")}
          className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition active:scale-95 ${
            subView === "summary"
              ? "bg-emerald-500 text-slate-950 shadow-sm"
              : "text-slate-300 hover:bg-slate-800"
          }`}
        >
          <TableProperties className="h-4 w-4" />
          <span>{t.subSummary}</span>
        </button>
      </div>

      {/* View 1: Aaj ki Haziri (All Staff Quick Mark) */}
      {subView === "haziri" && (
        <AajKiHaziri
          staff={data.staff}
          staffAttendance={data.staffAttendance}
          language={data.language}
          onSaveDay={onSaveDay}
          onDeleteDay={onDeleteDay}
        />
      )}

      {/* View 2: Month Summary Table (All Staff + Salary) */}
      {subView === "summary" && (
        <>
          <MonthNavigator
            year={year}
            monthIndex={monthIndex}
            onPrev={() => handleShiftMonth(-1)}
            onNext={() => handleShiftMonth(1)}
            onJumpToday={handleJumpToday}
            showTodayButton={!isCurrentMonth}
          />
          <StaffMonthSummary
            data={data}
            monthKey={monthKey}
            daysInMonth={daysInMonth}
            onSelectStaffCalendar={(staffId) => {
              onSelectStaff(staffId);
              onChangeSubView("calendar");
            }}
          />
        </>
      )}

      {/* View 3: Individual Staff Calendar */}
      {subView === "calendar" && activeStaff && (
        <>
          {/* Staff Selector at top */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {t.selectStaff}
              </span>
              {activeStaff.monthlySalary ? (
                <span className="text-[11px] font-semibold text-emerald-400">
                  Salary: {formatINR(activeStaff.monthlySalary)}/mo
                </span>
              ) : null}
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              {data.staff.map((member) => {
                const isSelected = member.id === activeStaff.id;
                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => onSelectStaff(member.id)}
                    className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-bold transition active:scale-95 ${
                      isSelected
                        ? "border-emerald-400 bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40"
                        : "border-slate-700/80 bg-slate-800/70 text-slate-300 hover:bg-slate-800"
                    }`}
                  >
                    {member.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Big Today Quick Action for Selected Staff */}
          <button
            type="button"
            onClick={() => openDayEditor(todayKey)}
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-emerald-500/40 bg-gradient-to-r from-emerald-500/20 via-emerald-500/10 to-slate-900 px-4 py-4 text-left shadow-lg shadow-emerald-950/30 transition active:scale-[0.98]"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-slate-950">
                <CalendarCheck2 className="h-6 w-6" />
              </div>
              <div>
                <p className="text-base font-bold text-white">
                  {t.todayAttendanceFor(activeStaff.name)}
                </p>
                <p className="text-xs text-slate-300">
                  {todayRecord
                    ? `${t.markedLabel}: ${getStatusLabel(
                        todayRecord.status,
                        data.language
                      )}${todayRecord.note ? ` • ${todayRecord.note}` : ""}`
                    : t.tapToMarkToday}
                </p>
              </div>
            </div>
            {todayRecord ? (
              <span
                className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold ${
                  ATTENDANCE_STATUS_MAP[todayRecord.status].badgeBg
                }`}
              >
                {getStatusLabel(todayRecord.status, data.language)}
              </span>
            ) : (
              <span className="shrink-0 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950">
                {t.markNow}
              </span>
            )}
          </button>

          {/* Month Switcher */}
          <MonthNavigator
            year={year}
            monthIndex={monthIndex}
            onPrev={() => handleShiftMonth(-1)}
            onNext={() => handleShiftMonth(1)}
            onJumpToday={handleJumpToday}
            showTodayButton={!isCurrentMonth}
          />

          {/* Monthly Totals Card */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
            <div className="flex items-baseline justify-between border-b border-slate-800 pb-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  {t.workingDaysLabel(activeStaff.name)}
                </p>
                <p className="text-[11px] text-slate-500">
                  {t.workingDaysFormula}
                </p>
              </div>
              <div className="text-right">
                <span className="text-3xl font-extrabold text-emerald-400">
                  {formatDaysCount(staffSummary?.workingDays ?? 0)}
                </span>
                <span className="ml-1 text-sm font-medium text-slate-400">
                  / {daysInMonth} din
                </span>
              </div>
            </div>

            {staffSummary?.payableAmount !== null &&
              staffSummary?.payableAmount !== undefined && (
                <div className="mt-2.5 flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2">
                  <span className="text-xs font-semibold text-emerald-200">
                    {t.payableThisMonth}
                  </span>
                  <span className="text-base font-extrabold text-emerald-400">
                    {formatINR(staffSummary.payableAmount)}
                  </span>
                </div>
              )}

            <div className="mt-3 grid grid-cols-5 gap-1.5">
              {ATTENDANCE_STATUSES.map((status) => (
                <div
                  key={status.value}
                  className={`flex flex-col items-center rounded-xl border px-1 py-2 text-center ${status.cellBg} ${status.cellBorder}`}
                >
                  <span className={`text-lg font-extrabold ${status.cellText}`}>
                    {statusCountMap[status.value]}
                  </span>
                  <span className="mt-0.5 text-[10px] font-semibold leading-tight text-slate-200">
                    {getStatusLabel(status.value, data.language)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Monthly Calendar */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3">
            <div className="mb-2 grid grid-cols-7 gap-1.5 text-center">
              {WEEKDAY_LABELS.map((dayName) => (
                <div
                  key={dayName}
                  className="py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400"
                >
                  {dayName}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {calendarCells.map((cell, index) => {
                if (!cell) {
                  return (
                    <div key={`empty-${index}`} className="aspect-square" />
                  );
                }

                const record = activeAttendance[cell.dateKey];
                const meta = record
                  ? ATTENDANCE_STATUS_MAP[record.status]
                  : null;
                const isToday = cell.dateKey === todayKey;

                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    onClick={() => openDayEditor(cell.dateKey)}
                    aria-label={`${cell.dateKey}${
                      meta ? ` ${meta.label}` : ""
                    }`}
                    className={`relative flex aspect-square flex-col items-center justify-center rounded-xl border transition active:scale-95 ${
                      meta
                        ? `${meta.cellBg} ${meta.cellBorder}`
                        : "border-slate-800 bg-slate-800/40 hover:bg-slate-800"
                    } ${
                      isToday
                        ? "ring-2 ring-emerald-400 ring-offset-1 ring-offset-slate-950"
                        : ""
                    }`}
                  >
                    <span
                      className={`text-sm font-bold leading-none ${
                        meta ? "text-white" : "text-slate-300"
                      }`}
                    >
                      {cell.day}
                    </span>

                    {meta ? (
                      <span
                        className={`mt-1 text-[10px] font-extrabold leading-none ${meta.cellText}`}
                      >
                        {meta.shortLabel}
                      </span>
                    ) : (
                      <span className="mt-1 text-[10px] leading-none text-slate-600">
                        •
                      </span>
                    )}

                    {record?.note && (
                      <span
                        title={record.note}
                        className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-white/90"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Compact Color Legend */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 border-t border-slate-800 pt-2.5 text-[11px] text-slate-400">
              {ATTENDANCE_STATUSES.map((item) => (
                <div key={item.value} className="flex items-center gap-1.5">
                  <span className={`h-2.5 w-2.5 rounded-full ${item.dotBg}`} />
                  <span>{item.label}</span>
                </div>
              ))}
              <div className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-white/90" />
                <span>Note</span>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Bottom Sheet Modal for Marking Day */}
      {editingDate && activeStaff && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={closeDayEditor}
        >
          <div
            className="w-full max-w-md rounded-t-3xl border border-slate-800 bg-slate-900 p-5 pb-7 shadow-2xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-emerald-400">
                  {activeStaff.name} • Attendance Mark Karein
                </p>
                <h3 className="text-lg font-bold text-white">
                  {formatFriendlyDate(editingDate)} ({editingDate})
                </h3>
              </div>
              <button
                type="button"
                onClick={closeDayEditor}
                aria-label="Band karein"
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {ATTENDANCE_STATUSES.map((item) => {
                const selected = draftStatus === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setDraftStatus(item.value)}
                    className={`flex min-h-[52px] items-center justify-between rounded-2xl border px-4 py-2.5 text-left transition active:scale-[0.99] ${
                      selected
                        ? `${item.cellBg} ${item.cellBorder} ring-1 ring-white/30`
                        : "border-slate-800 bg-slate-800/60 hover:bg-slate-800"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`h-3.5 w-3.5 rounded-full ${item.dotBg}`}
                      />
                      <div>
                        <p className="text-sm font-bold text-white">
                          {getStatusLabel(item.value, data.language)}
                        </p>
                        <p className="text-xs text-slate-400">{item.hinglish}</p>
                      </div>
                    </div>
                    {selected && (
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-slate-950">
                        <Check className="h-4 w-4 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-4">
              <label
                htmlFor="attendance-note"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-300"
              >
                <MessageSquare className="h-3.5 w-3.5 text-slate-400" />
                {t.noteOptional}
              </label>
              <input
                id="attendance-note"
                type="text"
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
                placeholder="Jaise: Late aaya, Fever, Sunday off..."
                maxLength={120}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-3 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="mt-5 flex gap-2.5">
              {activeAttendance[editingDate] && (
                <button
                  type="button"
                  onClick={handleClearDay}
                  className="flex h-12 items-center justify-center gap-1.5 rounded-2xl border border-rose-500/40 bg-rose-500/15 px-4 text-sm font-bold text-rose-300 transition active:scale-95"
                >
                  <Trash2 className="h-4 w-4" />
                  {t.clearBtn}
                </button>
              )}
              <button
                type="button"
                onClick={handleSave}
                className="flex h-12 flex-1 items-center justify-center rounded-2xl bg-emerald-500 text-base font-bold text-slate-950 shadow-lg shadow-emerald-950/50 transition active:scale-95 hover:bg-emerald-400"
              >
                {t.saveBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
