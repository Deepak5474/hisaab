"use client";

import { useState } from "react";
import {
  CalendarDays,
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
import { StaffMember } from "@/types/hisaab";

interface StaffTabProps {
  staff: StaffMember[];
  onAddStaff: (payload: {
    name: string;
    mobile?: string;
    monthlySalary: number | null;
  }) => void;
  onUpdateStaff: (
    id: string,
    payload: {
      name: string;
      mobile?: string;
      monthlySalary: number | null;
    }
  ) => void;
  onDeleteStaff: (id: string) => void;
  onViewStaffCalendar: (id: string) => void;
  onRequireAdmin: (reason: string, action: () => void) => void;
}

export function StaffTab({
  staff,
  onAddStaff,
  onUpdateStaff,
  onDeleteStaff,
  onViewStaffCalendar,
  onRequireAdmin,
}: StaffTabProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState("");
  const [mobileInput, setMobileInput] = useState("");
  const [salaryInput, setSalaryInput] = useState("");
  const [formError, setFormError] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const totalMonthlyPayroll = staff.reduce(
    (sum, member) => sum + (member.monthlySalary ?? 0),
    0
  );

  const openAddForm = () => {
    setEditingId(null);
    setNameInput("");
    setMobileInput("");
    setSalaryInput("");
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
    const trimmedSalary = salaryInput.trim();
    if (trimmedSalary) {
      const val = Number(trimmedSalary);
      if (!Number.isFinite(val) || val <= 0) {
        setFormError("Sahi monthly salary daalein (ya khali chhodein).");
        return;
      }
      parsedSalary = Math.round(val * 100) / 100;
    }

    const payload = {
      name: trimmedName,
      mobile: mobileInput.trim() || undefined,
      monthlySalary: parsedSalary,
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
      {/* Add Staff CTA */}
      <button
        type="button"
        onClick={openAddForm}
        className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-emerald-500 px-4 py-4 text-base font-extrabold text-slate-950 shadow-lg shadow-emerald-950/50 transition active:scale-[0.98] hover:bg-emerald-400"
      >
        <UserPlus className="h-5 w-5 stroke-[2.5]" />
        Naya Staff Add Karein
      </button>

      {/* Staff Overview Card */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
            <Users className="h-4 w-4 text-emerald-400" />
            Total Staff
          </div>
          <p className="mt-1 text-2xl font-extrabold text-white">
            {staff.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
            <IndianRupee className="h-4 w-4 text-emerald-400" />
            Monthly Salary Base
          </div>
          <p className="mt-1 truncate text-xl font-extrabold text-emerald-400">
            {totalMonthlyPayroll > 0 ? formatINR(totalMonthlyPayroll) : "—"}
          </p>
        </div>
      </div>

      {/* Staff List */}
      <div className="space-y-2.5">
        <h2 className="px-1 text-sm font-bold text-slate-200">
          Sabhi Staff ({staff.length})
        </h2>

        {staff.map((member) => {
          const isConfirmingDelete = confirmDeleteId === member.id;
          const canDelete = staff.length > 1;

          return (
            <div
              key={member.id}
              className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-base font-extrabold text-emerald-300 ring-1 ring-emerald-500/30">
                    {member.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-base font-bold text-white">
                      {member.name}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                      {member.mobile && (
                        <span className="flex items-center gap-1">
                          <Phone className="h-3 w-3 text-slate-500" />
                          {member.mobile}
                        </span>
                      )}
                      <span
                        className={
                          member.monthlySalary
                            ? "font-semibold text-emerald-400"
                            : "text-slate-500"
                        }
                      >
                        {member.monthlySalary
                          ? `${formatINR(member.monthlySalary)} / month`
                          : "Salary set nahi"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditForm(member)}
                    aria-label={`${member.name} edit karein`}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-800 text-slate-300 transition active:scale-95 hover:bg-slate-700"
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
                    aria-label={`${member.name} delete karein`}
                    title={
                      canDelete
                        ? "Staff delete karein"
                        : "Kam se kam 1 staff hona zaroori hai"
                    }
                    className={`flex h-10 w-10 items-center justify-center rounded-xl border transition ${
                      canDelete
                        ? "border-rose-500/30 bg-rose-500/10 text-rose-400 active:scale-95 hover:bg-rose-500/20"
                        : "cursor-not-allowed border-slate-800 bg-slate-900 text-slate-600"
                    }`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-800/80 pt-2.5">
                <button
                  type="button"
                  onClick={() => onViewStaffCalendar(member.id)}
                  className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:text-emerald-300"
                >
                  <CalendarDays className="h-3.5 w-3.5" />
                  Attendance Calendar Dekhein
                </button>
                {!canDelete && (
                  <span className="text-[11px] text-slate-500">
                    Last member (Edit kar sakte hain)
                  </span>
                )}
              </div>

              {isConfirmingDelete && (
                <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3">
                  <p className="text-xs font-semibold text-rose-200">
                    <strong>{member.name}</strong> aur unki saari attendance
                    delete ho jayegi. Pakka?
                  </p>
                  <div className="mt-2.5 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="flex-1 rounded-xl bg-slate-800 py-2 text-xs font-bold text-slate-200"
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
                      className="flex-1 rounded-xl bg-rose-500 py-2 text-xs font-extrabold text-white"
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
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setIsFormOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-3xl border border-slate-800 bg-slate-900 p-5 pb-7 shadow-2xl sm:rounded-3xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {editingId ? "Staff Edit Karein" : "Naya Staff Add Karein"}
              </h3>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                aria-label="Band karein"
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-slate-300"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <label
                  htmlFor="staff-name"
                  className="mb-1.5 block text-xs font-semibold text-slate-300"
                >
                  Naam (Name) *
                </label>
                <input
                  id="staff-name"
                  type="text"
                  value={nameInput}
                  onChange={(e) => {
                    setNameInput(e.target.value);
                    setFormError("");
                  }}
                  placeholder="Jaise: Ramesh Kumar"
                  maxLength={60}
                  autoFocus
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-3 text-base font-semibold text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="staff-mobile"
                  className="mb-1.5 block text-xs font-semibold text-slate-300"
                >
                  Mobile Number (Optional)
                </label>
                <input
                  id="staff-mobile"
                  type="tel"
                  inputMode="tel"
                  value={mobileInput}
                  onChange={(e) => setMobileInput(e.target.value)}
                  placeholder="Jaise: 9876543210"
                  maxLength={20}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-3 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="staff-salary"
                  className="mb-1.5 block text-xs font-semibold text-slate-300"
                >
                  Monthly Salary in ₹ (Optional)
                </label>
                <div className="relative">
                  <IndianRupee className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-400" />
                  <input
                    id="staff-salary"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="1"
                    value={salaryInput}
                    onChange={(e) => {
                      setSalaryInput(e.target.value);
                      setFormError("");
                    }}
                    placeholder="Jaise: 15000"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-9 pr-3.5 text-base font-bold text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {formError && (
              <p className="mt-3 text-xs font-semibold text-rose-400">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 text-base font-extrabold text-slate-950 shadow-lg shadow-emerald-950/50 transition active:scale-95 hover:bg-emerald-400"
            >
              <Plus className="h-5 w-5 stroke-[2.5]" />
              {editingId ? "Staff Update Karein" : "Staff Save Karein"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
