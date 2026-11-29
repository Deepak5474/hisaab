"use client";

import { useState } from "react";
import {
  CalendarDays,
  ChevronRight,
  IndianRupee,
  Pencil,
  Phone,
  Plus,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { formatINR } from "@/lib/format";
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
import { StaffDetailView } from "./StaffDetailView";

interface StaffTabProps {
  ownerName: string;
  businessName?: string;
  staff: StaffMember[];
  staffAttendance: Record<string, Record<string, AttendanceRecord>>;
  advances: AdvanceRecord[];
  overtimeEntries: OvertimeRecord[];
  bonusEntries: BonusRecord[];
  language: AppLanguage;
  theme: AppTheme;
  onAddStaff: (payload: {
    name: string;
    mobile?: string;
    monthlySalary: number | null;
    overtimeRate: number | null;
  }) => void;
  onUpdateStaff: (
    id: string,
    payload: {
      name: string;
      mobile?: string;
      monthlySalary: number | null;
      overtimeRate: number | null;
    }
  ) => void;
  onDeleteStaff: (id: string) => void;
  onViewStaffCalendar: (id: string) => void;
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

export function StaffTab({
  ownerName,
  businessName,
  staff,
  staffAttendance,
  advances,
  overtimeEntries,
  bonusEntries,
  language,
  theme,
  onAddStaff,
  onUpdateStaff,
  onDeleteStaff,
  onViewStaffCalendar,
  onAddAdvance,
  onDeleteAdvance,
  onAddOvertime,
  onDeleteOvertime,
  onAddBonus,
  onDeleteBonus,
  onRequireAdmin,
}: StaffTabProps) {
  const t = getStrings(language);
  const [detailStaffId, setDetailStaffId] = useState<string | null>(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState("");
  const [mobileInput, setMobileInput] = useState("");
  const [salaryInput, setSalaryInput] = useState("");
  const [otRateInput, setOtRateInput] = useState("");
  const [formError, setFormError] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const detailMember = detailStaffId
    ? staff.find((s) => s.id === detailStaffId) ?? null
    : null;

  if (detailMember) {
    return (
      <StaffDetailView
        ownerName={ownerName}
        businessName={businessName}
        member={detailMember}
        attendanceRecords={staffAttendance[detailMember.id]}
        advances={advances}
        overtimeEntries={overtimeEntries}
        bonusEntries={bonusEntries}
        language={language}
        theme={theme}
        onBack={() => setDetailStaffId(null)}
        onViewCalendar={() => onViewStaffCalendar(detailMember.id)}
        onAddAdvance={onAddAdvance}
        onDeleteAdvance={onDeleteAdvance}
        onAddOvertime={onAddOvertime}
        onDeleteOvertime={onDeleteOvertime}
        onAddBonus={onAddBonus}
        onDeleteBonus={onDeleteBonus}
        onRequireAdmin={onRequireAdmin}
      />
    );
  }

  const totalMonthlyPayroll = staff.reduce(
    (sum, member) => sum + (member.monthlySalary ?? 0),
    0
  );

  const openAddForm = () => {
    setEditingId(null);
    setNameInput("");
    setMobileInput("");
    setSalaryInput("");
    setOtRateInput("");
    setFormError("");
    setIsFormOpen(true);
  };

  const openEditForm = (member: StaffMember) => {
    setEditingId(member.id);
    setNameInput(member.name);
    setMobileInput(member.mobile ?? "");
    setSalaryInput(
      member.monthlySalary !== null && member.monthlySalary !== undefined
        ? String(member.monthlySalary)
        : ""
    );
    setOtRateInput(
      member.overtimeRate !== null && member.overtimeRate !== undefined
        ? String(member.overtimeRate)
        : ""
    );
    setFormError("");
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = nameInput.trim();
    if (!trimmedName) {
      setFormError("Staff member ka naam zaroori hai.");
      return;
    }

    let parsedSalary: number | null = null;
    if (salaryInput.trim()) {
      const val = Number(salaryInput.trim());
      if (!Number.isFinite(val) || val <= 0) {
        setFormError("Sahi monthly salary daalein (ya khali chhodein).");
        return;
      }
      parsedSalary = Math.round(val * 100) / 100;
    }

    let parsedOtRate: number | null = null;
    if (otRateInput.trim()) {
      const val = Number(otRateInput.trim());
      if (!Number.isFinite(val) || val <= 0) {
        setFormError("Sahi OT rate daalein (ya khali chhodein).");
        return;
      }
      parsedOtRate = Math.round(val * 100) / 100;
    }

    const payload = {
      name: trimmedName,
      mobile: mobileInput.trim() || undefined,
      monthlySalary: parsedSalary,
      overtimeRate: parsedOtRate,
    };

    if (editingId) {
      onUpdateStaff(editingId, payload);
    } else {
      onAddStaff(payload);
    }
    setIsFormOpen(false);
  };

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={openAddForm}
        className="h-accent-btn flex w-full items-center justify-center gap-2.5 rounded-2xl px-4 py-4 text-base font-extrabold transition active:scale-[0.98]"
      >
        <UserPlus className="h-5 w-5 stroke-[2.5]" />
        {t.addStaffBtn}
      </button>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="h-glass-surface p-3.5">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--h-muted)]">
            <Users className="h-4 w-4 text-[var(--h-accent-text)]" />
            {t.totalStaffLabel}
          </div>
          <p className="mt-1 text-2xl font-extrabold text-[var(--h-text)]">
            {staff.length}
          </p>
        </div>

        <div className="h-glass-surface p-3.5">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--h-muted)]">
            <IndianRupee className="h-4 w-4 text-[var(--h-accent-text)]" />
            {t.monthlyPayrollBase}
          </div>
          <p className="mt-1 truncate text-xl font-extrabold text-[var(--h-accent-text)]">
            {totalMonthlyPayroll > 0 ? formatINR(totalMonthlyPayroll) : "—"}
          </p>
        </div>
      </div>

      <div className="space-y-2.5">
        <h2 className="px-1 text-sm font-bold text-[var(--h-text-2)]">
          {t.allStaffCount(staff.length)}
        </h2>

        {staff.map((member) => {
          const isConfirmingDelete = confirmDeleteId === member.id;
          const canDelete = staff.length > 1;

          return (
            <div key={member.id} className="h-glass-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setDetailStaffId(member.id)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <div className="h-accent-pill flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-base font-extrabold">
                    {member.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-base font-bold text-[var(--h-text)]">
                      {member.name}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--h-muted)]">
                      {member.mobile && (
                        <span className="flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {member.mobile}
                        </span>
                      )}
                      <span
                        className={
                          member.monthlySalary
                            ? "font-semibold text-[var(--h-accent-text)]"
                            : "text-[var(--h-muted)]"
                        }
                      >
                        {member.monthlySalary
                          ? `${formatINR(member.monthlySalary)} / ${t.perMonth}`
                          : t.noSalarySet}
                      </span>
                    </div>
                  </div>
                </button>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditForm(member)}
                    aria-label={`${member.name} edit`}
                    className="h-subtle flex h-10 w-10 items-center justify-center rounded-xl border text-[var(--h-text-2)] transition active:scale-95"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={!canDelete}
                    onClick={() =>
                      setConfirmDeleteId(
                        isConfirmingDelete ? null : member.id
                      )
                    }
                    aria-label={`${member.name} delete`}
                    style={
                      canDelete
                        ? {
                            backgroundColor: "var(--h-danger-soft)",
                            borderColor: "var(--h-danger-border)",
                            color: "var(--h-danger-text)",
                          }
                        : undefined
                    }
                    className={`flex h-10 w-10 items-center justify-center rounded-xl border transition ${
                      canDelete
                        ? "active:scale-95"
                        : "h-subtle cursor-not-allowed opacity-40"
                    }`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--h-border)] pt-2.5">
                <button
                  type="button"
                  onClick={() => setDetailStaffId(member.id)}
                  className="flex items-center gap-1 text-xs font-bold text-[var(--h-accent-text)] hover:opacity-80"
                >
                  <span>{t.openStaffPage}</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => onViewStaffCalendar(member.id)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-[var(--h-text-2)] hover:opacity-80"
                >
                  <CalendarDays className="h-3.5 w-3.5 text-[var(--h-muted)]" />
                  {t.viewCalendar}
                </button>
              </div>

              {isConfirmingDelete && (
                <div
                  style={{
                    backgroundColor: "var(--h-danger-soft)",
                    borderColor: "var(--h-danger-border)",
                    color: "var(--h-danger-text)",
                  }}
                  className="mt-3 rounded-xl border p-3"
                >
                  <p className="text-xs font-semibold">
                    <strong>{member.name}</strong> aur unki saari attendance
                    delete ho jayegi. Pakka?
                  </p>
                  <div className="mt-2.5 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="h-subtle flex-1 rounded-xl border py-2 text-xs font-bold text-[var(--h-text)]"
                    >
                      Nahi
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onRequireAdmin(
                          `${member.name} ko delete karne ke liye Admin PIN daalein`,
                          () => {
                            onDeleteStaff(member.id);
                            setConfirmDeleteId(null);
                          }
                        );
                      }}
                      className="flex-1 rounded-xl bg-rose-600 py-2 text-xs font-extrabold text-white"
                    >
                      Haan, Delete Karo
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add / Edit Staff Bottom Sheet */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setIsFormOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="h-glass-modal h-animate-modal w-full max-w-md rounded-t-3xl p-5 pb-7 sm:rounded-3xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[var(--h-text)]">
                {editingId ? "Staff Edit Karein" : t.addStaffBtn}
              </h3>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="h-subtle flex h-10 w-10 items-center justify-center rounded-xl border text-[var(--h-text-2)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--h-text-2)]">
                  Naam (Name) *
                </label>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => {
                    setNameInput(e.target.value);
                    setFormError("");
                  }}
                  placeholder="Jaise: Ramesh Kumar"
                  maxLength={60}
                  autoFocus
                  className="h-input w-full rounded-xl px-3.5 py-3 text-base font-semibold focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--h-text-2)]">
                  Mobile Number (Optional)
                </label>
                <input
                  type="tel"
                  inputMode="tel"
                  value={mobileInput}
                  onChange={(e) => setMobileInput(e.target.value)}
                  placeholder="Jaise: 9876543210"
                  maxLength={20}
                  className="h-input w-full rounded-xl px-3.5 py-3 text-sm focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[var(--h-text-2)]">
                    Monthly Salary ₹ (Optional)
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="1"
                    value={salaryInput}
                    onChange={(e) => {
                      setSalaryInput(e.target.value);
                      setFormError("");
                    }}
                    placeholder="15000"
                    className="h-input w-full rounded-xl px-3 py-3 text-base font-bold"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[var(--h-text-2)]">
                    {t.otRateLabel}
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="1"
                    value={otRateInput}
                    onChange={(e) => {
                      setOtRateInput(e.target.value);
                      setFormError("");
                    }}
                    placeholder="100"
                    className="h-input w-full rounded-xl px-3 py-3 text-base font-bold"
                  />
                </div>
              </div>
            </div>

            {formError && (
              <p className="mt-3 text-xs font-semibold text-[var(--h-danger-text)]">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="h-accent-btn mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-base font-extrabold transition active:scale-95"
            >
              <Plus className="h-5 w-5 stroke-[2.5]" />
              {t.saveBtn}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
