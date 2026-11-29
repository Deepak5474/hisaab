"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  FileSpreadsheet,
  FileText,
  IndianRupee,
  Pencil,
  Plus,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { EXPENSE_CATEGORIES, EXPENSE_CATEGORY_MAP } from "@/lib/constants";
import { exportKharchaExcel, exportKharchaPdf } from "@/lib/exportReports";
import {
  formatFriendlyDate,
  formatINR,
  getTodayKey,
  shiftMonth,
  toMonthKey,
} from "@/lib/format";
import { getExpenseCategoryLabel, getStrings } from "@/lib/i18n";
import {
  ExpenseCategory,
  ExpenseRecord,
  HisaabData,
} from "@/types/hisaab";
import { CategoryPieChart, CategoryTotalItem } from "./CategoryPieChart";
import { MonthNavigator } from "./MonthNavigator";

interface KharchaTabProps {
  data: HisaabData;
  onAddExpense: (payload: {
    amount: number;
    category: ExpenseCategory;
    date: string;
    note?: string;
  }) => void;
  onUpdateExpense: (
    id: string,
    payload: {
      amount: number;
      category: ExpenseCategory;
      date: string;
      note?: string;
    }
  ) => void;
  onDeleteExpense: (id: string) => void;
  onSetBudget: (budget: number | null) => void;
  onRequireAdmin: (reason: string, action: () => void) => void;
}

export function KharchaTab({
  data,
  onAddExpense,
  onUpdateExpense,
  onDeleteExpense,
  onSetBudget,
  onRequireAdmin,
}: KharchaTabProps) {
  const { expenses, monthlyBudget, language } = data;
  const t = getStrings(language);
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [monthIndex, setMonthIndex] = useState(now.getMonth());
  const [exporting, setExporting] = useState<"excel" | "pdf" | null>(null);
  const [exportStatus, setExportStatus] = useState("");

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [amountInput, setAmountInput] = useState("");
  const [categoryInput, setCategoryInput] = useState<ExpenseCategory>("Khana");
  const [dateInput, setDateInput] = useState(getTodayKey());
  const [noteInput, setNoteInput] = useState("");
  const [formError, setFormError] = useState("");

  const [isBudgetOpen, setIsBudgetOpen] = useState(false);
  const [budgetInput, setBudgetInput] = useState("");

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const monthKey = toMonthKey(year, monthIndex);
  const isCurrentMonth =
    year === now.getFullYear() && monthIndex === now.getMonth();

  const monthExpenses = useMemo(() => {
    return expenses
      .filter((exp) => exp.date.startsWith(monthKey))
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [expenses, monthKey]);

  const monthTotal = useMemo(() => {
    return monthExpenses.reduce((sum, item) => sum + item.amount, 0);
  }, [monthExpenses]);

  const categoryBreakdown: CategoryTotalItem[] = useMemo(() => {
    const totals = new Map<ExpenseCategory, number>();
    for (const exp of monthExpenses) {
      totals.set(exp.category, (totals.get(exp.category) ?? 0) + exp.amount);
    }

    return Array.from(totals.entries())
      .map(([category, total]) => ({
        category,
        total,
        percentage: monthTotal > 0 ? (total / monthTotal) * 100 : 0,
      }))
      .sort((a, b) => b.total - a.total);
  }, [monthExpenses, monthTotal]);

  const groupedByDate = useMemo(() => {
    const groups: Array<{
      date: string;
      dayTotal: number;
      items: ExpenseRecord[];
    }> = [];
    const map = new Map<string, ExpenseRecord[]>();

    for (const exp of monthExpenses) {
      const list = map.get(exp.date);
      if (list) {
        list.push(exp);
      } else {
        map.set(exp.date, [exp]);
      }
    }

    for (const [date, items] of map.entries()) {
      const dayTotal = items.reduce((sum, i) => sum + i.amount, 0);
      groups.push({ date, dayTotal, items });
    }
    return groups;
  }, [monthExpenses]);

  const openAddForm = () => {
    setEditingId(null);
    setAmountInput("");
    setCategoryInput("Khana");
    setDateInput(getTodayKey());
    setNoteInput("");
    setFormError("");
    setIsFormOpen(true);
  };

  const openEditForm = (exp: ExpenseRecord) => {
    setEditingId(exp.id);
    setAmountInput(String(exp.amount));
    setCategoryInput(exp.category);
    setDateInput(exp.date);
    setNoteInput(exp.note ?? "");
    setFormError("");
    setIsFormOpen(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(amountInput);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setFormError("Sahi amount daalein (0 se zyada).");
      return;
    }
    if (!dateInput) {
      setFormError("Date select karein.");
      return;
    }

    const payload = {
      amount: Math.round(parsed * 100) / 100,
      category: categoryInput,
      date: dateInput,
      note: noteInput.trim() || undefined,
    };

    if (editingId) {
      onUpdateExpense(editingId, payload);
    } else {
      onAddExpense(payload);
    }

    const [expYear, expMonth] = dateInput.split("-").map(Number);
    if (expYear && expMonth) {
      setYear(expYear);
      setMonthIndex(expMonth - 1);
    }

    setIsFormOpen(false);
  };

  const openBudgetEditor = () => {
    setBudgetInput(monthlyBudget !== null ? String(monthlyBudget) : "");
    setIsBudgetOpen(true);
  };

  const handleBudgetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = budgetInput.trim();
    if (!trimmed) {
      onSetBudget(null);
      setIsBudgetOpen(false);
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return;
    }
    onSetBudget(Math.round(parsed * 100) / 100);
    setIsBudgetOpen(false);
  };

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

  const budgetPercent =
    monthlyBudget && monthlyBudget > 0
      ? Math.min(100, Math.round((monthTotal / monthlyBudget) * 100))
      : 0;
  const isOverBudget = monthlyBudget !== null && monthTotal > monthlyBudget;
  const isNearBudget =
    monthlyBudget !== null &&
    !isOverBudget &&
    monthTotal >= monthlyBudget * 0.85;

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={openAddForm}
        className="h-accent-btn flex w-full items-center justify-center gap-2.5 rounded-2xl px-4 py-4 text-base font-extrabold transition active:scale-[0.98]"
      >
        <Plus className="h-5 w-5 stroke-[3]" />
        {t.addExpenseBtn}
      </button>

      <MonthNavigator
        year={year}
        monthIndex={monthIndex}
        onPrev={() => handleShiftMonth(-1)}
        onNext={() => handleShiftMonth(1)}
        onJumpToday={handleJumpToday}
        showTodayButton={!isCurrentMonth}
      />

      {/* Month Total & Budget Card */}
      <div className="h-glass-surface p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--h-muted)]">
              {t.monthTotalExpense}
            </p>
            <p className="mt-1 text-3xl font-extrabold tracking-tight text-[var(--h-text)]">
              {formatINR(monthTotal)}
            </p>
          </div>
          <button
            type="button"
            onClick={openBudgetEditor}
            className="h-subtle flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold text-[var(--h-text)] transition active:scale-95"
          >
            <Wallet className="h-3.5 w-3.5 text-[var(--h-accent-text)]" />
            {monthlyBudget !== null ? t.editBudget : t.setBudget}
          </button>
        </div>

        {monthlyBudget !== null && (
          <div className="mt-4 space-y-2 border-t border-[var(--h-border)] pt-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--h-muted)]">
                {t.monthlyBudgetLabel}:{" "}
                <strong className="text-[var(--h-text)]">
                  {formatINR(monthlyBudget)}
                </strong>
              </span>
              <span
                className="font-bold"
                style={{
                  color: isOverBudget
                    ? "var(--h-danger-text)"
                    : isNearBudget
                    ? "var(--h-warn-text)"
                    : "var(--h-accent-text)",
                }}
              >
                {Math.round((monthTotal / monthlyBudget) * 100)}% used
              </span>
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--h-subtle)]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${budgetPercent}%`,
                  backgroundColor: isOverBudget
                    ? "#ef4444"
                    : isNearBudget
                    ? "#f59e0b"
                    : "var(--h-accent)",
                }}
              />
            </div>

            {isOverBudget ? (
              <div
                style={{
                  backgroundColor: "var(--h-danger-soft)",
                  borderColor: "var(--h-danger-border)",
                  color: "var(--h-danger-text)",
                }}
                className="flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  <strong>{t.budgetCrossed}</strong>{" "}
                  <strong>{formatINR(monthTotal - monthlyBudget)}</strong>
                </span>
              </div>
            ) : (
              <p className="text-xs text-[var(--h-muted)]">
                {t.remainingBudget}:{" "}
                <strong className="text-[var(--h-accent-text)]">
                  {formatINR(monthlyBudget - monthTotal)}
                </strong>
              </p>
            )}
          </div>
        )}

        {/* Excel & PDF Export Buttons */}
        <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[var(--h-border)] pt-3">
          <button
            type="button"
            disabled={exporting !== null}
            onClick={async () => {
              setExporting("excel");
              setExportStatus("");
              try {
                const res = await exportKharchaExcel(data, monthKey);
                if (res === "downloaded") {
                  setExportStatus("Excel (.xlsx) download ho gayi!");
                }
              } catch {
                setExportStatus("Excel export nahi ho paya.");
              } finally {
                setExporting(null);
              }
            }}
            className="h-subtle flex h-11 items-center justify-center gap-2 rounded-xl border text-xs font-extrabold text-[var(--h-text)] transition active:scale-95 disabled:opacity-50"
          >
            <FileSpreadsheet className="h-4 w-4 text-[var(--h-accent-text)]" />
            <span>{exporting === "excel" ? "..." : t.excelBtn}</span>
          </button>

          <button
            type="button"
            disabled={exporting !== null}
            onClick={async () => {
              setExporting("pdf");
              setExportStatus("");
              try {
                const res = await exportKharchaPdf(data, monthKey);
                if (res === "downloaded") {
                  setExportStatus("PDF report download ho gaya!");
                }
              } catch {
                setExportStatus("PDF export nahi ho paya.");
              } finally {
                setExporting(null);
              }
            }}
            className="h-accent-btn flex h-11 items-center justify-center gap-2 rounded-xl text-xs font-extrabold transition active:scale-95 disabled:opacity-50"
          >
            <FileText className="h-4 w-4" />
            <span>{exporting === "pdf" ? "..." : t.pdfBtn}</span>
          </button>
        </div>

        {exportStatus && (
          <p className="mt-2 text-center text-[11px] font-semibold text-[var(--h-accent-text)]">
            {exportStatus}
          </p>
        )}
      </div>

      {/* Category Pie Chart */}
      <CategoryPieChart
        items={categoryBreakdown}
        totalAmount={monthTotal}
        language={language}
      />

      {/* Entries Grouped by Date */}
      <div className="space-y-3">
        <h3 className="px-1 text-sm font-bold text-[var(--h-text-2)]">
          {t.allExpensesCount(monthExpenses.length)}
        </h3>

        {groupedByDate.length === 0 ? (
          <div className="h-glass-surface border-dashed px-4 py-8 text-center">
            <p className="text-sm font-medium text-[var(--h-text-2)]">
              {t.noExpensesYet}
            </p>
          </div>
        ) : (
          groupedByDate.map((group) => (
            <div key={group.date} className="h-glass-surface overflow-hidden">
              <div className="flex items-center justify-between border-b border-[var(--h-border)] px-4 py-2.5">
                <span className="text-xs font-bold uppercase tracking-wide text-[var(--h-text-2)]">
                  {formatFriendlyDate(group.date)}
                </span>
                <span className="text-xs font-bold text-[var(--h-accent-text)]">
                  {formatINR(group.dayTotal)}
                </span>
              </div>

              <div className="divide-y divide-[var(--h-border)]">
                {group.items.map((item) => {
                  const meta = EXPENSE_CATEGORY_MAP[item.category];
                  const isConfirmingDelete = confirmDeleteId === item.id;

                  return (
                    <div key={item.id} className="px-4 py-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="h-subtle flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border text-lg">
                            {meta.emoji}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[var(--h-text)]">
                              {getExpenseCategoryLabel(item.category, language)}
                            </p>
                            {item.note && (
                              <p className="truncate text-xs text-[var(--h-muted)]">
                                {item.note}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-sm font-extrabold text-[var(--h-text)]">
                            {formatINR(item.amount)}
                          </span>
                          <button
                            type="button"
                            onClick={() => openEditForm(item)}
                            aria-label="Edit kharcha"
                            className="h-subtle flex h-9 w-9 items-center justify-center rounded-xl border text-[var(--h-text-2)] transition active:scale-95"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDeleteId(
                                isConfirmingDelete ? null : item.id
                              )
                            }
                            aria-label="Delete kharcha"
                            style={{
                              backgroundColor: "var(--h-danger-soft)",
                              borderColor: "var(--h-danger-border)",
                              color: "var(--h-danger-text)",
                            }}
                            className="flex h-9 w-9 items-center justify-center rounded-xl border transition active:scale-95"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {isConfirmingDelete && (
                        <div
                          style={{
                            backgroundColor: "var(--h-danger-soft)",
                            borderColor: "var(--h-danger-border)",
                            color: "var(--h-danger-text)",
                          }}
                          className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border px-3 py-2"
                        >
                          <span className="text-xs font-semibold">
                            Ye entry delete karein?
                          </span>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="h-subtle rounded-lg border px-3 py-1.5 text-xs font-semibold text-[var(--h-text)]"
                            >
                              Nahi
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onRequireAdmin(
                                  "Ye kharcha delete karne ke liye Admin PIN daalein",
                                  () => {
                                    onDeleteExpense(item.id);
                                    setConfirmDeleteId(null);
                                  }
                                );
                              }}
                              className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white"
                            >
                              Haan, Delete
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add / Edit Expense Modal */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setIsFormOpen(false)}
        >
          <form
            onSubmit={handleFormSubmit}
            onClick={(e) => e.stopPropagation()}
            className="h-glass-modal h-animate-modal w-full max-w-md rounded-t-3xl p-5 pb-7 sm:rounded-3xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[var(--h-text)]">
                {editingId ? "Kharcha Edit Karein" : "Naya Kharcha Likhein"}
              </h3>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                aria-label="Band karein"
                className="h-subtle flex h-10 w-10 items-center justify-center rounded-xl border text-[var(--h-text-2)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label
                htmlFor="expense-amount"
                className="mb-1.5 block text-xs font-semibold text-[var(--h-text-2)]"
              >
                Kitne Rupaye (₹)?
              </label>
              <div className="relative">
                <IndianRupee className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--h-accent-text)]" />
                <input
                  id="expense-amount"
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
                  className="h-input w-full rounded-2xl py-3.5 pl-10 pr-4 text-2xl font-extrabold focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4">
              <p className="mb-2 text-xs font-semibold text-[var(--h-text-2)]">
                Category Chunein
              </p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {EXPENSE_CATEGORIES.map((cat) => {
                  const selected = categoryInput === cat.value;
                  return (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => setCategoryInput(cat.value)}
                      className={`flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-bold transition active:scale-95 ${
                        selected
                          ? "h-accent-pill ring-1 ring-[var(--h-accent)]"
                          : "h-subtle text-[var(--h-text-2)]"
                      }`}
                    >
                      <span>{cat.emoji}</span>
                      <span>
                        {getExpenseCategoryLabel(cat.value, language)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="expense-date"
                  className="mb-1.5 block text-xs font-semibold text-[var(--h-text-2)]"
                >
                  Tarikh (Date)
                </label>
                <input
                  id="expense-date"
                  type="date"
                  value={dateInput}
                  onChange={(e) => setDateInput(e.target.value)}
                  className="h-input w-full rounded-xl px-3 py-3 text-sm focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="expense-note"
                  className="mb-1.5 block text-xs font-semibold text-[var(--h-text-2)]"
                >
                  {t.noteOptional}
                </label>
                <input
                  id="expense-note"
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Jaise: Doodh, Auto..."
                  maxLength={100}
                  className="h-input w-full rounded-xl px-3 py-3 text-sm focus:outline-none"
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
              {editingId ? "Update Karein" : t.saveBtn}
            </button>
          </form>
        </div>
      )}

      {/* Monthly Budget Modal */}
      {isBudgetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setIsBudgetOpen(false)}
        >
          <form
            onSubmit={handleBudgetSubmit}
            onClick={(e) => e.stopPropagation()}
            className="h-glass-modal h-animate-modal w-full max-w-md rounded-t-3xl p-5 pb-7 sm:rounded-3xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-[var(--h-text)]">
                  {t.monthlyBudgetLabel}
                </h3>
                <p className="text-xs text-[var(--h-muted)]">
                  Limit cross hone par warning dikhegi
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsBudgetOpen(false)}
                aria-label="Band karein"
                className="h-subtle flex h-10 w-10 items-center justify-center rounded-xl border text-[var(--h-text-2)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative">
              <IndianRupee className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--h-accent-text)]" />
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="1"
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                placeholder="Jaise: 15000"
                autoFocus
                className="h-input w-full rounded-2xl py-3.5 pl-10 pr-4 text-2xl font-extrabold focus:outline-none"
              />
            </div>

            <div className="mt-5 flex gap-2.5">
              {monthlyBudget !== null && (
                <button
                  type="button"
                  onClick={() => {
                    onSetBudget(null);
                    setIsBudgetOpen(false);
                  }}
                  style={{
                    backgroundColor: "var(--h-danger-soft)",
                    borderColor: "var(--h-danger-border)",
                    color: "var(--h-danger-text)",
                  }}
                  className="flex h-12 items-center justify-center rounded-2xl border px-4 text-sm font-bold"
                >
                  Budget Hatao
                </button>
              )}
              <button
                type="submit"
                className="h-accent-btn flex h-12 flex-1 items-center justify-center rounded-2xl text-base font-extrabold transition active:scale-95"
              >
                {t.saveBtn}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
