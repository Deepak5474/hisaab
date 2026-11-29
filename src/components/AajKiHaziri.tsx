"use client";

import { useState } from "react";
import { CalendarCheck2, MessageSquare } from "lucide-react";
import { formatStaffRateText, getStaffRate } from "@/lib/attendance";
import { formatFriendlyDate, getTodayKey } from "@/lib/format";
import { getStatusLabel, getStrings } from "@/lib/i18n";
import { getStatusThemeClasses } from "@/lib/themes";
import {
  AppLanguage,
  AppTheme,
  AttendanceRecord,
  AttendanceStatus,
  StaffMember,
} from "@/types/hisaab";

interface AajKiHaziriProps {
  staff: StaffMember[];
  staffAttendance: Record<string, Record<string, AttendanceRecord>>;
  language: AppLanguage;
  theme: AppTheme;
  onSaveDay: (
    staffId: string,
    dateKey: string,
    status: AttendanceStatus,
    note: string
  ) => void;
  onDeleteDay: (staffId: string, dateKey: string) => void;
}

const QUICK_BUTTONS: Array<{
  status: AttendanceStatus;
  short: string;
}> = [
  { status: "present", short: "P" },
  { status: "absent", short: "A" },
  { status: "leave", short: "L" },
  { status: "half_day", short: "Half" },
  { status: "holiday", short: "Holiday" },
];

export function AajKiHaziri({
  staff,
  staffAttendance,
  language,
  theme,
  onSaveDay,
  onDeleteDay,
}: AajKiHaziriProps) {
  const t = getStrings(language);
  const todayKey = getTodayKey();
  const [openNoteStaffId, setOpenNoteStaffId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const markedCount = staff.filter(
    (member) => Boolean(staffAttendance[member.id]?.[todayKey])
  ).length;

  const handleQuickTap = (
    member: StaffMember,
    status: AttendanceStatus,
    currentRecord?: AttendanceRecord
  ) => {
    if (currentRecord?.status === status) {
      onDeleteDay(member.id, todayKey);
      return;
    }
    const note = currentRecord?.note ?? "";
    onSaveDay(member.id, todayKey, status, note);
  };

  const toggleNoteEditor = (
    memberId: string,
    currentRecord?: AttendanceRecord
  ) => {
    if (openNoteStaffId === memberId) {
      setOpenNoteStaffId(null);
      return;
    }
    setNoteDrafts((prev) => ({
      ...prev,
      [memberId]: currentRecord?.note ?? "",
    }));
    setOpenNoteStaffId(memberId);
  };

  const handleSaveNote = (
    memberId: string,
    currentRecord?: AttendanceRecord
  ) => {
    const statusToUse: AttendanceStatus = currentRecord?.status ?? "present";
    const noteText = noteDrafts[memberId] ?? "";
    onSaveDay(memberId, todayKey, statusToUse, noteText);
    setOpenNoteStaffId(null);
  };

  return (
    <div className="space-y-3">
      {/* Header Banner */}
      <div className="h-glass-surface flex items-center justify-between gap-3 px-4 py-3.5">
        <div className="flex items-center gap-3">
          <div className="h-accent-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-xl">
            <CalendarCheck2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-extrabold text-[var(--h-text)]">
              {t.haziriTitle}
            </p>
            <p className="text-xs text-[var(--h-text-2)]">
              {t.haziriSubtitle(formatFriendlyDate(todayKey))}
            </p>
          </div>
        </div>
        <div className="h-subtle shrink-0 rounded-xl border px-3 py-1.5 text-center">
          <span className="text-sm font-extrabold text-[var(--h-accent-text)]">
            {markedCount}/{staff.length}
          </span>
          <p className="text-[10px] text-[var(--h-muted)]">{t.markedLabel}</p>
        </div>
      </div>

      {/* Staff List with Quick Buttons */}
      <div className="space-y-2.5">
        {staff.map((member) => {
          const record = staffAttendance[member.id]?.[todayKey];
          const statusCls = record
            ? getStatusThemeClasses(record.status, theme)
            : null;
          const isNoteOpen = openNoteStaffId === member.id;

          return (
            <div key={member.id} className="h-glass-surface p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-extrabold text-[var(--h-text)]">
                      {member.name}
                    </p>
                    {getStaffRate(member) !== null ? (
                      <span className="text-[11px] font-medium text-[var(--h-muted)]">
                        (
                        {formatStaffRateText(
                          member.salaryType,
                          getStaffRate(member),
                          language
                        )}
                        )
                      </span>
                    ) : null}
                  </div>
                  {record?.note && (
                    <p className="mt-0.5 truncate text-[11px] text-[var(--h-muted)]">
                      Note: {record.note}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {statusCls && record ? (
                    <span
                      className={`rounded-lg px-2 py-1 text-[11px] font-extrabold ${statusCls.badgeBg}`}
                    >
                      {getStatusLabel(record.status, language)}
                    </span>
                  ) : (
                    <span className="h-subtle rounded-lg border px-2 py-1 text-[11px] font-semibold text-[var(--h-muted)]">
                      {t.pendingLabel}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => toggleNoteEditor(member.id, record)}
                    aria-label={`${member.name} ke liye note`}
                    className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                      isNoteOpen || record?.note
                        ? "h-accent-pill"
                        : "h-subtle text-[var(--h-muted)]"
                    }`}
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* 5 Quick Buttons: P / A / L / Half / Holiday */}
              <div className="mt-3 grid grid-cols-5 gap-1.5">
                {QUICK_BUTTONS.map((btn) => {
                  const isSelected = record?.status === btn.status;
                  const btnCls = getStatusThemeClasses(btn.status, theme);
                  return (
                    <button
                      key={btn.status}
                      type="button"
                      onClick={() => handleQuickTap(member, btn.status, record)}
                      className={`flex min-h-[44px] items-center justify-center rounded-xl border text-xs font-extrabold transition active:scale-95 ${
                        isSelected
                          ? `${btnCls.badgeBg} border-transparent shadow-sm`
                          : "h-subtle text-[var(--h-text)]"
                      }`}
                    >
                      {btn.short}
                    </button>
                  );
                })}
              </div>

              {/* Inline Note Input */}
              {isNoteOpen && (
                <div className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    value={noteDrafts[member.id] ?? ""}
                    onChange={(e) =>
                      setNoteDrafts((prev) => ({
                        ...prev,
                        [member.id]: e.target.value,
                      }))
                    }
                    placeholder="Aaj ka note (optional)..."
                    maxLength={120}
                    className="h-input flex-1 rounded-xl px-3 py-2 text-xs focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveNote(member.id, record)}
                    className="h-accent-btn rounded-xl px-3.5 py-2 text-xs font-extrabold"
                  >
                    Save
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <p className="px-1 text-center text-[11px] text-[var(--h-muted)]">
        {t.haziriTip}
      </p>
    </div>
  );
}
