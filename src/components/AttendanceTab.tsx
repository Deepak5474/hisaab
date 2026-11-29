"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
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
import {
  computeStaffMonthSummary,
  formatStaffRateText,
  getDaysInMonth,
  getStaffRate,
} from "@/lib/attendance";
import { ATTENDANCE_STATUSES, WEEKDAY_LABELS } from "@/lib/constants";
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
import { getStatusThemeClasses } from "@/lib/themes";
import {
  AttendanceRecord,
  AttendanceStatus,
  HisaabData,
} from "@/types/hisaab";
import { AajKiHaziri } from "./AajKiHaziri";
import { MonthNavigator } from "./MonthNavigator";
import { StaffMonthSummary } from "./StaffMonthSummary";

export type AttendanceSubView = "calendar" | "haziri" | "summary";
const VIEW_ORDER: AttendanceSubView[] = ["calendar", "haziri", "summary"];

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
  externalOverlayOpen?: boolean;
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
  externalOverlayOpen = false,
}: AttendanceTabProps) {
  const t = getStrings(data.language);
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [monthIndex, setMonthIndex] = useState(now.getMonth());

  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<AttendanceStatus>("present");
  const [draftNote, setDraftNote] = useState("");
  const [isSlipOpen, setIsSlipOpen] = useState(false);

  const isSwipeDisabled = Boolean(
    externalOverlayOpen || editingDate || isSlipOpen
  );

  // Swipe gesture state
  const swipeTouchRef = useRef<{
    x: number;
    y: number;
    lockedAxis: "none" | "x" | "y";
    ignore: boolean;
  } | null>(null);
  const [dragPx, setDragPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (isSwipeDisabled) {
      swipeTouchRef.current = null;
      setIsDragging(false);
      setDragPx(0);
    }
  }, [isSwipeDisabled]);

  useEffect(() => {
    if (!editingDate) return;
    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
    };
  }, [editingDate]);

  const activeIndex = Math.max(0, VIEW_ORDER.indexOf(subView));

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

  const todayCls = todayRecord
    ? getStatusThemeClasses(todayRecord.status, data.theme)
    : null;

  const handleSwipeStart = (e: React.TouchEvent) => {
    if (isSwipeDisabled) return;
    const touch = e.touches?.[0];
    if (!touch) return;
    const target = e.target as HTMLElement | null;
    const hScrollEl = target?.closest('[data-hscroll="true"]');
    const shouldIgnore =
      Boolean(hScrollEl) &&
      (hScrollEl as HTMLElement).scrollWidth >
        (hScrollEl as HTMLElement).clientWidth + 2;

    swipeTouchRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      lockedAxis: "none",
      ignore: shouldIgnore,
    };
    setDragPx(0);
    setIsDragging(false);
  };

  const handleSwipeMove = (e: React.TouchEvent) => {
    if (isSwipeDisabled) return;
    const state = swipeTouchRef.current;
    const touch = e.touches?.[0];
    if (!state || state.ignore || !touch) return;
    const dx = touch.clientX - state.x;
    const dy = touch.clientY - state.y;

    if (state.lockedAxis === "none") {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      state.lockedAxis =
        Math.abs(dx) > Math.abs(dy) * 1.15 ? "x" : "y";
    }

    if (state.lockedAxis !== "x") return;

    setIsDragging(true);
    // Dampen drag at outer edges
    let clamped = dx;
    if (
      (activeIndex === 0 && dx > 0) ||
      (activeIndex === VIEW_ORDER.length - 1 && dx < 0)
    ) {
      clamped = dx * 0.25;
    }
    setDragPx(clamped);
  };

  const handleSwipeEnd = () => {
    if (isSwipeDisabled) {
      swipeTouchRef.current = null;
      setIsDragging(false);
      setDragPx(0);
      return;
    }
    const state = swipeTouchRef.current;
    if (state && !state.ignore && state.lockedAxis === "x") {
      if (dragPx < -55 && activeIndex < VIEW_ORDER.length - 1) {
        onChangeSubView(VIEW_ORDER[activeIndex + 1]);
      } else if (dragPx > 55 && activeIndex > 0) {
        onChangeSubView(VIEW_ORDER[activeIndex - 1]);
      }
    }
    swipeTouchRef.current = null;
    setIsDragging(false);
    setDragPx(0);
  };

  return (
    <div className="space-y-4">
      {/* Admin Unlock Indicator */}
      {isAdminUnlocked && (
        <div
          style={{
            backgroundColor: "var(--h-warn-soft)",
            borderColor: "var(--h-warn-border)",
            color: "var(--h-warn-text)",
          }}
          className="flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 text-xs"
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>
              Back-date edit unlocked:{" "}
              <strong>{formatCountdown(adminSecondsLeft)}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={onLockAdminNow}
            className="h-subtle flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold"
          >
            <Lock className="h-3 w-3" />
            Lock Now
          </button>
        </div>
      )}

      {/* 3 Tabs with Moving Underline */}
      <div className="h-glass-surface relative overflow-hidden p-1">
        <div className="grid grid-cols-3">
          <button
            type="button"
            onClick={() => onChangeSubView("calendar")}
            className={`relative z-10 flex min-h-[44px] items-center justify-center gap-1.5 px-2 text-xs font-bold transition-colors ${
              subView === "calendar"
                ? "text-[var(--h-accent-text)]"
                : "text-[var(--h-muted)] hover:text-[var(--h-text)]"
            }`}
          >
            <CalendarDays className="h-4 w-4" />
            <span>{t.subCalendar}</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeSubView("haziri")}
            className={`relative z-10 flex min-h-[44px] items-center justify-center gap-1.5 px-2 text-xs font-bold transition-colors ${
              subView === "haziri"
                ? "text-[var(--h-accent-text)]"
                : "text-[var(--h-muted)] hover:text-[var(--h-text)]"
            }`}
          >
            <UserCheck className="h-4 w-4" />
            <span>{t.subHaziri}</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeSubView("summary")}
            className={`relative z-10 flex min-h-[44px] items-center justify-center gap-1.5 px-2 text-xs font-bold transition-colors ${
              subView === "summary"
                ? "text-[var(--h-accent-text)]"
                : "text-[var(--h-muted)] hover:text-[var(--h-text)]"
            }`}
          >
            <TableProperties className="h-4 w-4" />
            <span>{t.subSummary}</span>
          </button>
        </div>

        {/* Moving Underline Indicator */}
        <div
          aria-hidden="true"
          style={{
            width: "33.3333%",
            transform: `translateX(${activeIndex * 100}%)`,
            backgroundColor: "var(--h-accent)",
          }}
          className="h-[3px] rounded-full transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
        />
      </div>

      {/* Swipeable Horizontal Track */}
      <div
        className="overflow-hidden"
        onTouchStart={handleSwipeStart}
        onTouchMove={handleSwipeMove}
        onTouchEnd={handleSwipeEnd}
      >
        <div
          style={{
            transform: `translateX(calc(-${activeIndex * (100 / 3)}% + ${dragPx}px))`,
          }}
          className={`flex w-[300%] items-start ${
            isDragging
              ? ""
              : "transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          }`}
        >
          {/* Pane 1: Calendar */}
          <div className="w-1/3 shrink-0 space-y-4">
            {activeStaff && (
              <>
                <div className="h-glass-surface p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--h-muted)]">
                      {t.selectStaff}
                    </span>
                    {getStaffRate(activeStaff) !== null ? (
                      <span className="text-[11px] font-semibold text-[var(--h-accent-text)]">
                        {formatStaffRateText(
                          activeStaff.salaryType,
                          getStaffRate(activeStaff),
                          data.language
                        )}
                      </span>
                    ) : null}
                  </div>

                  <div
                    data-hscroll="true"
                    className="flex gap-2 overflow-x-auto pb-1"
                  >
                    {data.staff.map((member) => {
                      const isSelected = member.id === activeStaff.id;
                      return (
                        <button
                          key={member.id}
                          type="button"
                          onClick={() => onSelectStaff(member.id)}
                          className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-bold transition active:scale-95 ${
                            isSelected
                              ? "h-accent-pill"
                              : "h-subtle text-[var(--h-text-2)]"
                          }`}
                        >
                          {member.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openDayEditor(todayKey)}
                  className="h-glass-surface flex w-full items-center justify-between gap-3 px-4 py-4 text-left transition active:scale-[0.98]"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="h-accent-btn flex h-12 w-12 shrink-0 items-center justify-center rounded-xl">
                      <CalendarCheck2 className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-base font-bold text-[var(--h-text)]">
                        {t.todayAttendanceFor(activeStaff.name)}
                      </p>
                      <p className="text-xs text-[var(--h-text-2)]">
                        {todayRecord
                          ? `${t.markedLabel}: ${getStatusLabel(
                              todayRecord.status,
                              data.language
                            )}${todayRecord.note ? ` • ${todayRecord.note}` : ""}`
                          : t.tapToMarkToday}
                      </p>
                    </div>
                  </div>
                  {todayRecord && todayCls ? (
                    <span
                      className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold ${todayCls.badgeBg}`}
                    >
                      {getStatusLabel(todayRecord.status, data.language)}
                    </span>
                  ) : (
                    <span className="h-accent-btn shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold">
                      {t.markNow}
                    </span>
                  )}
                </button>

                <MonthNavigator
                  year={year}
                  monthIndex={monthIndex}
                  onPrev={() => handleShiftMonth(-1)}
                  onNext={() => handleShiftMonth(1)}
                  onJumpToday={handleJumpToday}
                  showTodayButton={!isCurrentMonth}
                />

                <div className="h-glass-surface p-4">
                  <div className="flex items-baseline justify-between border-b border-[var(--h-border)] pb-3">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-[var(--h-muted)]">
                        {t.workingDaysLabel(activeStaff.name)}
                      </p>
                      <p className="text-[11px] text-[var(--h-muted)]">
                        {activeStaff.holidayPaid
                          ? t.workingDaysFormula
                          : "Present + (Half Day × 0.5)"}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-3xl font-extrabold text-[var(--h-accent-text)]">
                        {formatDaysCount(staffSummary?.workingDays ?? 0)}
                      </span>
                      <span className="ml-1 text-sm font-medium text-[var(--h-muted)]">
                        / {daysInMonth} din
                      </span>
                    </div>
                  </div>

                  {staffSummary?.payableAmount !== null &&
                    staffSummary?.payableAmount !== undefined && (
                      <div className="h-accent-pill mt-2.5 flex items-center justify-between rounded-xl px-3 py-2">
                        <span className="text-xs font-semibold">
                          {t.payableThisMonth}
                        </span>
                        <span className="text-base font-extrabold">
                          {formatINR(staffSummary.payableAmount)}
                        </span>
                      </div>
                    )}

                  <div className="mt-3 grid grid-cols-5 gap-1.5">
                    {ATTENDANCE_STATUSES.map((status) => {
                      const cls = getStatusThemeClasses(
                        status.value,
                        data.theme
                      );
                      return (
                        <div
                          key={status.value}
                          className={`flex flex-col items-center rounded-xl border px-1 py-2 text-center ${cls.cellBg} ${cls.cellBorder}`}
                        >
                          <span
                            className={`text-lg font-extrabold ${cls.cellText}`}
                          >
                            {statusCountMap[status.value]}
                          </span>
                          <span className="mt-0.5 text-[10px] font-semibold leading-tight text-[var(--h-text)]">
                            {getStatusLabel(status.value, data.language)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="h-glass-surface p-3">
                  <div className="mb-2 grid grid-cols-7 gap-1.5 text-center">
                    {WEEKDAY_LABELS.map((dayName) => (
                      <div
                        key={dayName}
                        className="py-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--h-muted)]"
                      >
                        {dayName}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1.5">
                    {calendarCells.map((cell, index) => {
                      if (!cell) {
                        return (
                          <div
                            key={`empty-${index}`}
                            className="aspect-square"
                          />
                        );
                      }

                      const record = activeAttendance[cell.dateKey];
                      const meta = record
                        ? ATTENDANCE_STATUSES.find(
                            (s) => s.value === record.status
                          )
                        : null;
                      const cls = record
                        ? getStatusThemeClasses(record.status, data.theme)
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
                          style={
                            isToday
                              ? { boxShadow: "0 0 0 2px var(--h-accent)" }
                              : undefined
                          }
                          className={`relative flex aspect-square flex-col items-center justify-center rounded-xl border transition active:scale-95 ${
                            cls
                              ? `${cls.cellBg} ${cls.cellBorder}`
                              : "h-subtle text-[var(--h-text-2)]"
                          }`}
                        >
                          <span
                            className={`text-sm font-bold leading-none ${
                              cls ? cls.cellText : "text-[var(--h-text-2)]"
                            }`}
                          >
                            {cell.day}
                          </span>

                          {meta && cls ? (
                            <span
                              className={`mt-1 text-[10px] font-extrabold leading-none ${cls.cellText}`}
                            >
                              {meta.shortLabel}
                            </span>
                          ) : (
                            <span className="mt-1 text-[10px] leading-none text-[var(--h-muted)]">
                              •
                            </span>
                          )}

                          {record?.note && (
                            <span
                              title={record.note}
                              style={{ backgroundColor: "var(--h-text)" }}
                              className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full opacity-80"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 border-t border-[var(--h-border)] pt-2.5 text-[11px] text-[var(--h-muted)]">
                    {ATTENDANCE_STATUSES.map((item) => {
                      const cls = getStatusThemeClasses(item.value, data.theme);
                      return (
                        <div
                          key={item.value}
                          className="flex items-center gap-1.5"
                        >
                          <span
                            className={`h-2.5 w-2.5 rounded-full ${cls.dotBg}`}
                          />
                          <span>
                            {getStatusLabel(item.value, data.language)}
                          </span>
                        </div>
                      );
                    })}
                    <div className="flex items-center gap-1.5">
                      <span
                        style={{ backgroundColor: "var(--h-text)" }}
                        className="h-1.5 w-1.5 rounded-full opacity-80"
                      />
                      <span>{t.noteLabel}</span>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Pane 2: Aaj ki Haziri */}
          <div className="w-1/3 shrink-0">
            <AajKiHaziri
              staff={data.staff}
              staffAttendance={data.staffAttendance}
              language={data.language}
              theme={data.theme}
              onSaveDay={onSaveDay}
              onDeleteDay={onDeleteDay}
            />
          </div>

          {/* Pane 3: Month Summary */}
          <div className="w-1/3 shrink-0 space-y-4">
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
              onSlipOpenChange={setIsSlipOpen}
            />
          </div>
        </div>
      </div>

      {/* Bottom Sheet Modal for Marking Day */}
      {editingDate &&
        activeStaff &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
            onClick={closeDayEditor}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
          >
            <div
              className="h-glass-modal h-animate-modal w-full max-w-md rounded-t-3xl p-5 pb-7 sm:rounded-3xl"
              onClick={(e) => e.stopPropagation()}
            >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-[var(--h-accent-text)]">
                  {activeStaff.name} • Attendance
                </p>
                <h3 className="text-lg font-bold text-[var(--h-text)]">
                  {formatFriendlyDate(editingDate)} ({editingDate})
                </h3>
              </div>
              <button
                type="button"
                onClick={closeDayEditor}
                aria-label="Band karein"
                className="h-subtle flex h-10 w-10 items-center justify-center rounded-xl border text-[var(--h-text-2)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {ATTENDANCE_STATUSES.map((item) => {
                const selected = draftStatus === item.value;
                const cls = getStatusThemeClasses(item.value, data.theme);
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setDraftStatus(item.value)}
                    className={`flex min-h-[52px] items-center justify-between rounded-2xl border px-4 py-2.5 text-left transition active:scale-[0.99] ${
                      selected
                        ? `${cls.cellBg} ${cls.cellBorder} ring-2 ring-[var(--h-accent)]`
                        : "h-subtle"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`h-3.5 w-3.5 rounded-full ${cls.dotBg}`}
                      />
                      <div>
                        <p
                          className={`text-sm font-bold ${
                            selected ? cls.cellText : "text-[var(--h-text)]"
                          }`}
                        >
                          {getStatusLabel(item.value, data.language)}
                        </p>
                        <p className="text-xs text-[var(--h-muted)]">
                          {item.hinglish}
                        </p>
                      </div>
                    </div>
                    {selected && (
                      <span className="h-accent-btn flex h-6 w-6 items-center justify-center rounded-full">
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
                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--h-text-2)]"
              >
                <MessageSquare className="h-3.5 w-3.5 text-[var(--h-muted)]" />
                {t.noteOptional}
              </label>
              <input
                id="attendance-note"
                type="text"
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
                placeholder="Jaise: Late aaya, Fever, Sunday off..."
                maxLength={120}
                className="h-input w-full rounded-xl px-3.5 py-3 text-sm focus:outline-none"
              />
            </div>

            <div className="mt-5 flex gap-2.5">
              {activeAttendance[editingDate] && (
                <button
                  type="button"
                  onClick={handleClearDay}
                  style={{
                    backgroundColor: "var(--h-danger-soft)",
                    borderColor: "var(--h-danger-border)",
                    color: "var(--h-danger-text)",
                  }}
                  className="flex h-12 items-center justify-center gap-1.5 rounded-2xl border px-4 text-sm font-bold transition active:scale-95"
                >
                  <Trash2 className="h-4 w-4" />
                  {t.clearBtn}
                </button>
              )}
              <button
                type="button"
                onClick={handleSave}
                className="h-accent-btn flex h-12 flex-1 items-center justify-center rounded-2xl text-base font-bold transition active:scale-95"
              >
                {t.saveBtn}
              </button>
            </div>
          </div>
        </div>,
          document.body
        )}
    </div>
  );
}
