"use client";

import { useState } from "react";
import { CalendarCheck2, MessageSquare } from "lucide-react";
import { ATTENDANCE_STATUS_MAP } from "@/lib/constants";
import { formatFriendlyDate, formatINR, getTodayKey } from "@/lib/format";
import { getStatusLabel, getStrings } from "@/lib/i18n";
import {
  AppLanguage,
  AttendanceRecord,
  AttendanceStatus,
  StaffMember,
} from "@/types/hisaab";

interface AajKiHaziriProps {
  staff: StaffMember[];
  staffAttendance: Record<string, Record<string, AttendanceRecord>>;
  language: AppLanguage;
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
  activeClass: string;
}> = [
  {
    status: "present",
    short: "P",
    activeClass: "border-emerald-400 bg-emerald-500 text-slate-950",
  },
  {
    status: "absent",
    short: "A",
    activeClass: "border-rose-400 bg-rose-500 text-white",
  },
  {
    status: "leave",
    short: "L",
    activeClass: "border-sky-400 bg-sky-400 text-slate-950",
  },
  {
    status: "half_day",
    short: "Half",
    activeClass: "border-amber-400 bg-amber-400 text-slate-950",
  },
  {
    status: "holiday",
    short: "Holiday",
    activeClass: "border-purple-400 bg-purple-400 text-slate-950",
  },
];

export function AajKiHaziri({
  staff,
  staffAttendance,
  language,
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
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/35 bg-gradient-to-r from-emerald-500/15 via-emerald-500/5 to-slate-900 px-4 py-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-slate-950">
            <CalendarCheck2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-extrabold text-white">{t.haziriTitle}</p>
            <p className="text-xs text-slate-300">
              {t.haziriSubtitle(formatFriendlyDate(todayKey))}
            </p>
          </div>
        </div>
        <div className="shrink-0 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-center">
          <span className="text-sm font-extrabold text-emerald-400">
            {markedCount}/{staff.length}
          </span>
          <p className="text-[10px] text-slate-400">{t.markedLabel}</p>
        </div>
      </div>

      {/* Staff List with Quick Buttons */}
      <div className="space-y-2.5">
        {staff.map((member) => {
          const record = staffAttendance[member.id]?.[todayKey];
          const statusMeta = record
            ? ATTENDANCE_STATUS_MAP[record.status]
            : null;
          const isNoteOpen = openNoteStaffId === member.id;

          return (
            <div
              key={member.id}
              className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-extrabold text-white">
                      {member.name}
                    </p>
                    {member.monthlySalary ? (
                      <span className="text-[11px] font-medium text-slate-400">
                        ({formatINR(member.monthlySalary)})
                      </span>
                    ) : null}
                  </div>
                  {record?.note && (
                    <p className="mt-0.5 truncate text-[11px] text-slate-400">
                      Note: {record.note}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {statusMeta && record ? (
                    <span
                      className={`rounded-lg px-2 py-1 text-[11px] font-extrabold ${statusMeta.badgeBg}`}
                    >
                      {getStatusLabel(record.status, language)}
                    </span>
                  ) : (
                    <span className="rounded-lg border border-slate-700 bg-slate-800/80 px-2 py-1 text-[11px] font-semibold text-slate-400">
                      {t.pendingLabel}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => toggleNoteEditor(member.id, record)}
                    aria-label={`${member.name} ke liye note`}
                    className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                      isNoteOpen || record?.note
                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                        : "border-slate-700/80 bg-slate-800 text-slate-400 hover:text-slate-200"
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
                  return (
                    <button
                      key={btn.status}
                      type="button"
                      onClick={() => handleQuickTap(member, btn.status, record)}
                      className={`flex min-h-[44px] items-center justify-center rounded-xl border text-xs font-extrabold transition active:scale-95 ${
                        isSelected
                          ? `${btn.activeClass} shadow-sm`
                          : "border-slate-700/80 bg-slate-800/70 text-slate-200 hover:bg-slate-800"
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
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveNote(member.id, record)}
                    className="rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-extrabold text-slate-950"
                  >
                    Save
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <p className="px-1 text-center text-[11px] text-slate-500">
        {t.haziriTip}
      </p>
    </div>
  );
}
