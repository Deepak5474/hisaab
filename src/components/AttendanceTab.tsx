"use client";

import { useMemo, useState } from "react";
import { CalendarCheck2, Check, MessageSquare, Trash2, X } from "lucide-react";
import {
  ATTENDANCE_STATUS_MAP,
  ATTENDANCE_STATUSES,
  WEEKDAY_LABELS,
} from "@/lib/constants";
import {
  formatDaysCount,
  formatFriendlyDate,
  getTodayKey,
  pad2,
  shiftMonth,
  toMonthKey,
} from "@/lib/format";
import { AttendanceRecord, AttendanceStatus } from "@/types/hisaab";
import { MonthNavigator } from "./MonthNavigator";

interface AttendanceTabProps {
  attendance: Record<string, AttendanceRecord>;
  onSaveDay: (dateKey: string, status: AttendanceStatus, note: string) => void;
  onDeleteDay: (dateKey: string) => void;
}

export function AttendanceTab({
  attendance,
  onSaveDay,
  onDeleteDay,
}: AttendanceTabProps) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [monthIndex, setMonthIndex] = useState(now.getMonth());

  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<AttendanceStatus>("present");
  const [draftNote, setDraftNote] = useState("");

  const todayKey = getTodayKey();
  const todayRecord = attendance[todayKey];
  const monthKey = toMonthKey(year, monthIndex);
  const isCurrentMonth =
    year === now.getFullYear() && monthIndex === now.getMonth();

  const openDayEditor = (dateKey: string) => {
    const existing = attendance[dateKey];
    setEditingDate(dateKey);
    setDraftStatus(existing ? existing.status : "present");
    setDraftNote(existing?.note ?? "");
  };

  const closeDayEditor = () => {
    setEditingDate(null);
  };

  const handleSave = () => {
    if (!editingDate) return;
    onSaveDay(editingDate, draftStatus, draftNote);
    setEditingDate(null);
  };

  const handleClearDay = () => {
    if (!editingDate) return;
    onDeleteDay(editingDate);
    setEditingDate(null);
  };

  const monthStats = useMemo(() => {
    const counts: Record<AttendanceStatus, number> = {
      present: 0,
      absent: 0,
      leave: 0,
      half_day: 0,
      holiday: 0,
    };

    for (const rec of Object.values(attendance)) {
      if (rec.date.startsWith(monthKey)) {
        counts[rec.status] += 1;
      }
    }

    const totalWorkingDays = counts.present + counts.half_day * 0.5;
    return { counts, totalWorkingDays };
  }, [attendance, monthKey]);

  const calendarCells = useMemo(() => {
    const firstDayWeekday = new Date(year, monthIndex, 1).getDay();
    const totalDaysInMonth = new Date(year, monthIndex + 1, 0).getDate();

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

  return (
    <div className="space-y-4">
      {/* Big Today Quick Action */}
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
            <p className="text-base font-bold text-white">Aaj ki Attendance</p>
            <p className="text-xs text-slate-300">
              {todayRecord
                ? `Marked: ${ATTENDANCE_STATUS_MAP[todayRecord.status].label}${
                    todayRecord.note ? ` • ${todayRecord.note}` : ""
                  }`
                : "Tap karke aaj ka status lagayein"}
            </p>
          </div>
        </div>
        {todayRecord ? (
          <span
            className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold ${
              ATTENDANCE_STATUS_MAP[todayRecord.status].badgeBg
            }`}
          >
            {ATTENDANCE_STATUS_MAP[todayRecord.status].label}
          </span>
        ) : (
          <span className="shrink-0 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950">
            Mark Karo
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
              Total Working Days
            </p>
            <p className="text-[11px] text-slate-500">
              Present + (Half Day × 0.5)
            </p>
          </div>
          <div className="text-right">
            <span className="text-3xl font-extrabold text-emerald-400">
              {formatDaysCount(monthStats.totalWorkingDays)}
            </span>
            <span className="ml-1 text-sm font-medium text-slate-400">
              din
            </span>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-5 gap-1.5">
          {ATTENDANCE_STATUSES.map((status) => (
            <div
              key={status.value}
              className={`flex flex-col items-center rounded-xl border px-1 py-2 text-center ${status.cellBg} ${status.cellBorder}`}
            >
              <span className={`text-lg font-extrabold ${status.cellText}`}>
                {monthStats.counts[status.value]}
              </span>
              <span className="mt-0.5 text-[10px] font-semibold leading-tight text-slate-200">
                {status.value === "holiday"
                  ? "Holiday"
                  : status.value === "half_day"
                  ? "Half Day"
                  : status.label}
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
              return <div key={`empty-${index}`} className="aspect-square" />;
            }

            const record = attendance[cell.dateKey];
            const meta = record ? ATTENDANCE_STATUS_MAP[record.status] : null;
            const isToday = cell.dateKey === todayKey;

            return (
              <button
                key={cell.dateKey}
                type="button"
                onClick={() => openDayEditor(cell.dateKey)}
                aria-label={`${cell.dateKey}${meta ? ` ${meta.label}` : ""}`}
                className={`relative flex aspect-square flex-col items-center justify-center rounded-xl border transition active:scale-95 ${
                  meta
                    ? `${meta.cellBg} ${meta.cellBorder}`
                    : "border-slate-800 bg-slate-800/40 hover:bg-slate-800"
                } ${isToday ? "ring-2 ring-emerald-400 ring-offset-1 ring-offset-slate-950" : ""}`}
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

      {/* Bottom Sheet Modal for Marking Day */}
      {editingDate && (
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
                  Attendance Mark Karein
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
                          {item.label}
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
                Note (Optional)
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
              {attendance[editingDate] && (
                <button
                  type="button"
                  onClick={handleClearDay}
                  className="flex h-12 items-center justify-center gap-1.5 rounded-2xl border border-rose-500/40 bg-rose-500/15 px-4 text-sm font-bold text-rose-300 transition active:scale-95"
                >
                  <Trash2 className="h-4 w-4" />
                  Hatao
                </button>
              )}
              <button
                type="button"
                onClick={handleSave}
                className="flex h-12 flex-1 items-center justify-center rounded-2xl bg-emerald-500 text-base font-bold text-slate-950 shadow-lg shadow-emerald-950/50 transition active:scale-95 hover:bg-emerald-400"
              >
                Save Karo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
