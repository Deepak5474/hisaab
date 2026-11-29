"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  IndianRupee,
  Pencil,
  Plus,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { EXPENSE_CATEGORIES, EXPENSE_CATEGORY_MAP } from "@/lib/constants";
import {
  formatFriendlyDate,
  formatINR,
  getTodayKey,
  shiftMonth,
  toMonthKey,
} from "@/lib/format";
import { getExpenseCategoryLabel, getStrings } from "@/lib/i18n";
import { AppLanguage, ExpenseCategory, ExpenseRecord } from "@/types/hisaab";
import { CategoryPieChart, CategoryTotalItem } from "./CategoryPieChart";
import { MonthNavigator } from "./MonthNavigator";

interface KharchaTabProps {
  expenses: ExpenseRecord[];
  monthlyBudget: number | null;
  language: AppLanguage;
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
  expenses,
  monthlyBudget,
  language,
  onAddExpense,
  onUpdateExpense,
  onDeleteExpense,
  onSetBudget,
  onRequireAdmin,
}: KharchaTabProps) {
  const t = getStrings(language);
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [monthIndex, setMonthIndex] = useState(now.getMonth());

  // Add/Edit Expense Modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [amountInput, setAmountInput] = useState("");
  const [categoryInput, setCategoryInput] = useState<ExpenseCategory>("Khana");
  const [dateInput, setDateInput] = useState(getTodayKey());
  const [noteInput, setNoteInput] = useState("");
  const [formError, setFormError] = useState("");

  // Budget editor state
  const [isBudgetOpen, setIsBudgetOpen] = useState(false);
  const [budgetInput, setBudgetInput] = useState("");

  // Delete confirmation id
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

    // Jump to the expense's month so user sees the saved entry immediately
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
      {/* Big Add Kharcha Button */}
      <button
        type="button"
        onClick={openAddForm}
        className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-emerald-500 px-4 py-4 text-base font-extrabold text-slate-950 shadow-lg shadow-emerald-950/50 transition active:scale-[0.98] hover:bg-emerald-400"
      >
        <Plus className="h-5 w-5 stroke-[3]" />
        {t.addExpenseBtn}
      </button>

      {/* Month Navigator */}
      <MonthNavigator
        year={year}
        monthIndex={monthIndex}
        onPrev={() => handleShiftMonth(-1)}
        onNext={() => handleShiftMonth(1)}
        onJumpToday={handleJumpToday}
        showTodayButton={!isCurrentMonth}
      />

      {/* Month Total & Budget Card */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              {t.monthTotalExpense}
            </p>
            <p className="mt-1 text-3xl font-extrabold tracking-tight text-white">
              {formatINR(monthTotal)}
            </p>
          </div>
          <button
            type="button"
            onClick={openBudgetEditor}
            className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 transition active:scale-95 hover:bg-slate-700"
          >
            <Wallet className="h-3.5 w-3.5 text-emerald-400" />
            {monthlyBudget !== null ? t.editBudget : t.setBudget}
          </button>
        </div>

        {monthlyBudget !== null && (
          <div className="mt-4 space-y-2 border-t border-slate-800 pt-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">
                {t.monthlyBudgetLabel}:{" "}
                <strong className="text-slate-200">
                  {formatINR(monthlyBudget)}
                </strong>
              </span>
              <span
                className={`font-bold ${
                  isOverBudget
                    ? "text-rose-400"
                    : isNearBudget
                    ? "text-amber-400"
                    : "text-emerald-400"
                }`}
              >
                {Math.round((monthTotal / monthlyBudget) * 100)}% used
              </span>
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isOverBudget
                    ? "bg-rose-500"
                    : isNearBudget
                    ? "bg-amber-400"
                    : "bg-emerald-500"
                }`}
                style={{ width: `${budgetPercent}%` }}
              />
            </div>

            {isOverBudget ? (
              <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2.5 text-xs text-rose-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>
                  <strong>{t.budgetCrossed}</strong>{" "}
                  <strong>{formatINR(monthTotal - monthlyBudget)}</strong>
                </span>
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                {t.remainingBudget}:{" "}
                <strong className="text-emerald-400">
                  {formatINR(monthlyBudget - monthTotal)}
                </strong>
              </p>
            )}
          </div>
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
        <h3 className="px-1 text-sm font-bold text-slate-200">
          {t.allExpensesCount(monthExpenses.length)}
        </h3>

        {groupedByDate.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 px-4 py-8 text-center">
            <p className="text-sm font-medium text-slate-300">
              {t.noExpensesYet}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Upar &ldquo;Naya Kharcha Add Karein&rdquo; button dabayein.
            </p>
          </div>
        ) : (
          groupedByDate.map((group) => (
            <div
              key={group.date}
              className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/90"
            >
              <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-4 py-2.5">
                <span className="text-xs font-bold uppercase tracking-wide text-slate-300">
                  {formatFriendlyDate(group.date)}
                </span>
                <span className="text-xs font-bold text-emerald-400">
                  {formatINR(group.dayTotal)}
                </span>
              </div>

              <div className="divide-y divide-slate-800/80">
                {group.items.map((item) => {
                  const meta = EXPENSE_CATEGORY_MAP[item.category];
                  const isConfirmingDelete = confirmDeleteId === item.id;

                  return (
                    <div key={item.id} className="px-4 py-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border text-lg ${meta.pillBg} ${meta.pillBorder}`}
                          >
                            {meta.emoji}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-white">
                              {getExpenseCategoryLabel(item.category, language)}
                            </p>
                            {item.note && (
                              <p className="truncate text-xs text-slate-400">
                                {item.note}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-sm font-extrabold text-white">
                            {formatINR(item.amount)}
                          </span>
                          <button
                            type="button"
                            onClick={() => openEditForm(item)}
                            aria-label="Edit kharcha"
                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-800 text-slate-300 transition active:scale-95 hover:bg-slate-700"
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
                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400 transition active:scale-95 hover:bg-rose-500/20"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {isConfirmingDelete && (
                        <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2">
                          <span className="text-xs font-semibold text-rose-200">
                            Ye entry delete karein?
                          </span>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200"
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
                              className="rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-bold text-white"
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
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setIsFormOpen(false)}
        >
          <form
            onSubmit={handleFormSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-3xl border border-slate-800 bg-slate-900 p-5 pb-7 shadow-2xl sm:rounded-3xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {editingId ? "Kharcha Edit Karein" : "Naya Kharcha Likhein"}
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

            {/* Amount */}
            <div>
              <label
                htmlFor="expense-amount"
                className="mb-1.5 block text-xs font-semibold text-slate-300"
              >
                Kitne Rupaye (₹)?
              </label>
              <div className="relative">
                <IndianRupee className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-emerald-400" />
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
                  className="w-full rounded-2xl border border-slate-700 bg-slate-950 py-3.5 pl-10 pr-4 text-2xl font-extrabold text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Category Chips */}
            <div className="mt-4">
              <p className="mb-2 text-xs font-semibold text-slate-300">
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
                          ? `${cat.pillBg} ${cat.pillBorder} ${cat.pillText} ring-1 ring-white/30`
                          : "border-slate-800 bg-slate-800/60 text-slate-300 hover:bg-slate-800"
                      }`}
                    >
                      <span>{cat.emoji}</span>
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Date & Note */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="expense-date"
                  className="mb-1.5 block text-xs font-semibold text-slate-300"
                >
                  Tarikh (Date)
                </label>
                <input
                  id="expense-date"
                  type="date"
                  value={dateInput}
                  onChange={(e) => setDateInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="expense-note"
                  className="mb-1.5 block text-xs font-semibold text-slate-300"
                >
                  Note (Optional)
                </label>
                <input
                  id="expense-note"
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Jaise: Doodh, Auto..."
                  maxLength={100}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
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
              className="mt-5 flex h-12 w-full items-center justify-center rounded-2xl bg-emerald-500 text-base font-extrabold text-slate-950 shadow-lg shadow-emerald-950/50 transition active:scale-95 hover:bg-emerald-400"
            >
              {editingId ? "Update Karein" : "Kharcha Save Karein"}
            </button>
          </form>
        </div>
      )}

      {/* Monthly Budget Modal */}
      {isBudgetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setIsBudgetOpen(false)}
        >
          <form
            onSubmit={handleBudgetSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-3xl border border-slate-800 bg-slate-900 p-5 pb-7 shadow-2xl sm:rounded-3xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">
                  Mahine ka Budget Set Karein
                </h3>
                <p className="text-xs text-slate-400">
                  Limit cross hone par warning dikhegi
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsBudgetOpen(false)}
                aria-label="Band karein"
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-slate-300"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative">
              <IndianRupee className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-emerald-400" />
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="1"
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                placeholder="Jaise: 15000"
                autoFocus
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 py-3.5 pl-10 pr-4 text-2xl font-extrabold text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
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
                  className="flex h-12 items-center justify-center rounded-2xl border border-rose-500/40 bg-rose-500/15 px-4 text-sm font-bold text-rose-300"
                >
                  Budget Hatao
                </button>
              )}
              <button
                type="submit"
                className="flex h-12 flex-1 items-center justify-center rounded-2xl bg-emerald-500 text-base font-extrabold text-slate-950 transition active:scale-95 hover:bg-emerald-400"
              >
                Budget Save Karein
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
