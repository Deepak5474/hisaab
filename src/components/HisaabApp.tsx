"use client";

import { useEffect, useState } from "react";
import { CalendarDays, IndianRupee, Settings, WifiOff } from "lucide-react";
import {
  clearHisaabData,
  EMPTY_HISAAB_DATA,
  loadHisaabData,
  saveHisaabData,
} from "@/lib/storage";
import {
  AppTab,
  AttendanceStatus,
  ExpenseCategory,
  HisaabData,
} from "@/types/hisaab";
import { AttendanceTab } from "./AttendanceTab";
import { KharchaTab } from "./KharchaTab";
import { SettingsTab } from "./SettingsTab";

function generateExpenseId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `exp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function HisaabApp() {
  const [activeTab, setActiveTab] = useState<AppTab>("attendance");
  const [data, setData] = useState<HisaabData>(EMPTY_HISAAB_DATA);
  const [hydrated, setHydrated] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    setData(loadHisaabData());
    setHydrated(true);

    const updateOnlineStatus = () => {
      setIsOffline(!navigator.onLine);
    };
    updateOnlineStatus();
    window.addEventListener("online", updateOnlineStatus);
    window.addEventListener("offline", updateOnlineStatus);
    return () => {
      window.removeEventListener("online", updateOnlineStatus);
      window.removeEventListener("offline", updateOnlineStatus);
    };
  }, []);

  const updateData = (updater: (prev: HisaabData) => HisaabData) => {
    setData((prev) => {
      const next = updater(prev);
      saveHisaabData(next);
      return next;
    });
  };

  const handleSaveAttendance = (
    dateKey: string,
    status: AttendanceStatus,
    note: string
  ) => {
    const trimmedNote = note.trim();
    updateData((prev) => ({
      ...prev,
      attendance: {
        ...prev.attendance,
        [dateKey]: {
          date: dateKey,
          status,
          note: trimmedNote || undefined,
          updatedAt: new Date().toISOString(),
        },
      },
    }));
  };

  const handleDeleteAttendance = (dateKey: string) => {
    updateData((prev) => {
      const nextAttendance = { ...prev.attendance };
      delete nextAttendance[dateKey];
      return {
        ...prev,
        attendance: nextAttendance,
      };
    });
  };

  const handleAddExpense = (payload: {
    amount: number;
    category: ExpenseCategory;
    date: string;
    note?: string;
  }) => {
    const now = new Date().toISOString();
    updateData((prev) => ({
      ...prev,
      expenses: [
        {
          id: generateExpenseId(),
          amount: payload.amount,
          category: payload.category,
          date: payload.date,
          note: payload.note,
          createdAt: now,
          updatedAt: now,
        },
        ...prev.expenses,
      ],
    }));
  };

  const handleUpdateExpense = (
    id: string,
    payload: {
      amount: number;
      category: ExpenseCategory;
      date: string;
      note?: string;
    }
  ) => {
    updateData((prev) => ({
      ...prev,
      expenses: prev.expenses.map((item) =>
        item.id === id
          ? {
              ...item,
              ...payload,
              updatedAt: new Date().toISOString(),
            }
          : item
      ),
    }));
  };

  const handleDeleteExpense = (id: string) => {
    updateData((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((item) => item.id !== id),
    }));
  };

  const handleSetBudget = (budget: number | null) => {
    updateData((prev) => ({
      ...prev,
      monthlyBudget: budget,
    }));
  };

  const handleImportData = (nextData: HisaabData) => {
    saveHisaabData(nextData);
    setData(nextData);
  };

  const handleClearAll = () => {
    clearHisaabData();
    setData(EMPTY_HISAAB_DATA);
  };

  const tabMeta: Record<AppTab, { title: string; subtitle: string }> = {
    attendance: {
      title: "Hisaab",
      subtitle: "Roz ki Attendance & Kaam ke Din",
    },
    kharcha: {
      title: "Kharcha",
      subtitle: "Mahine ka Kharcha & Budget",
    },
    settings: {
      title: "Settings",
      subtitle: "Backup, Excel CSV & Phone Data",
    },
  };

  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col border-x border-slate-900/80 bg-slate-950">
        {/* Top App Header */}
        <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 px-4 py-3 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-lg font-black text-slate-950 shadow-sm shadow-emerald-950">
                ₹
              </div>
              <div>
                <h1 className="text-lg font-extrabold leading-tight tracking-tight text-white">
                  {tabMeta[activeTab].title}
                </h1>
                <p className="text-[11px] font-medium text-slate-400">
                  {tabMeta[activeTab].subtitle}
                </p>
              </div>
            </div>

            {isOffline ? (
              <span className="flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-300">
                <WifiOff className="h-3 w-3" />
                Offline
              </span>
            ) : (
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                Local Saved
              </span>
            )}
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 px-4 pb-24 pt-4">
          {!hydrated ? (
            <div className="space-y-3 pt-4">
              <div className="h-20 animate-pulse rounded-2xl bg-slate-900" />
              <div className="h-14 animate-pulse rounded-2xl bg-slate-900" />
              <div className="h-64 animate-pulse rounded-2xl bg-slate-900" />
            </div>
          ) : (
            <>
              {activeTab === "attendance" && (
                <AttendanceTab
                  attendance={data.attendance}
                  onSaveDay={handleSaveAttendance}
                  onDeleteDay={handleDeleteAttendance}
                />
              )}

              {activeTab === "kharcha" && (
                <KharchaTab
                  expenses={data.expenses}
                  monthlyBudget={data.monthlyBudget}
                  onAddExpense={handleAddExpense}
                  onUpdateExpense={handleUpdateExpense}
                  onDeleteExpense={handleDeleteExpense}
                  onSetBudget={handleSetBudget}
                />
              )}

              {activeTab === "settings" && (
                <SettingsTab
                  data={data}
                  onImportData={handleImportData}
                  onClearAll={handleClearAll}
                />
              )}
            </>
          )}
        </main>

        {/* Bottom Navigation Bar */}
        <nav
          aria-label="Main navigation"
          className="fixed bottom-0 left-1/2 z-40 w-full max-w-md -translate-x-1/2 border-t border-slate-800 bg-slate-950/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
        >
          <div className="grid grid-cols-3 gap-1 py-1.5">
            <button
              type="button"
              onClick={() => setActiveTab("attendance")}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-2xl transition active:scale-95 ${
                activeTab === "attendance"
                  ? "bg-emerald-500/15 text-emerald-400"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <CalendarDays className="h-5 w-5" />
              <span className="text-xs font-bold">Attendance</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("kharcha")}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-2xl transition active:scale-95 ${
                activeTab === "kharcha"
                  ? "bg-emerald-500/15 text-emerald-400"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <IndianRupee className="h-5 w-5" />
              <span className="text-xs font-bold">Kharcha</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("settings")}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-2xl transition active:scale-95 ${
                activeTab === "settings"
                  ? "bg-emerald-500/15 text-emerald-400"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Settings className="h-5 w-5" />
              <span className="text-xs font-bold">Settings</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}
