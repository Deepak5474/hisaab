import { AttendanceStatus, ExpenseCategory } from "@/types/hisaab";

export interface AttendanceStatusMeta {
  value: AttendanceStatus;
  label: string;
  hinglish: string;
  shortLabel: string;
  hex: string;
  cellBg: string;
  cellBorder: string;
  cellText: string;
  badgeBg: string;
  dotBg: string;
}

export const ATTENDANCE_STATUSES: AttendanceStatusMeta[] = [
  {
    value: "present",
    label: "Present",
    hinglish: "Haazir (Full Day)",
    shortLabel: "P",
    hex: "#22c55e",
    cellBg: "bg-emerald-500/20",
    cellBorder: "border-emerald-500/60",
    cellText: "text-emerald-300",
    badgeBg: "bg-emerald-500 text-slate-950",
    dotBg: "bg-emerald-400",
  },
  {
    value: "half_day",
    label: "Half Day",
    hinglish: "Aadha Din (0.5)",
    shortLabel: "½",
    hex: "#f59e0b",
    cellBg: "bg-amber-500/20",
    cellBorder: "border-amber-500/60",
    cellText: "text-amber-300",
    badgeBg: "bg-amber-400 text-slate-950",
    dotBg: "bg-amber-400",
  },
  {
    value: "absent",
    label: "Absent",
    hinglish: "Chhutti / Nahi Gaye",
    shortLabel: "A",
    hex: "#ef4444",
    cellBg: "bg-rose-500/20",
    cellBorder: "border-rose-500/60",
    cellText: "text-rose-300",
    badgeBg: "bg-rose-500 text-white",
    dotBg: "bg-rose-400",
  },
  {
    value: "leave",
    label: "Leave",
    hinglish: "Approved Leave",
    shortLabel: "L",
    hex: "#38bdf8",
    cellBg: "bg-sky-500/20",
    cellBorder: "border-sky-500/60",
    cellText: "text-sky-300",
    badgeBg: "bg-sky-400 text-slate-950",
    dotBg: "bg-sky-400",
  },
  {
    value: "holiday",
    label: "Holiday / Off",
    hinglish: "Week Off / Tyohar",
    shortLabel: "H",
    hex: "#a855f7",
    cellBg: "bg-purple-500/20",
    cellBorder: "border-purple-500/60",
    cellText: "text-purple-300",
    badgeBg: "bg-purple-400 text-slate-950",
    dotBg: "bg-purple-400",
  },
];

export const ATTENDANCE_STATUS_MAP: Record<
  AttendanceStatus,
  AttendanceStatusMeta
> = ATTENDANCE_STATUSES.reduce(
  (acc, item) => {
    acc[item.value] = item;
    return acc;
  },
  {} as Record<AttendanceStatus, AttendanceStatusMeta>
);

export interface ExpenseCategoryMeta {
  value: ExpenseCategory;
  label: string;
  emoji: string;
  hex: string;
  pillBg: string;
  pillBorder: string;
  pillText: string;
}

export const EXPENSE_CATEGORIES: ExpenseCategoryMeta[] = [
  {
    value: "Khana",
    label: "Khana",
    emoji: "🍛",
    hex: "#f97316",
    pillBg: "bg-orange-500/15",
    pillBorder: "border-orange-500/40",
    pillText: "text-orange-300",
  },
  {
    value: "Petrol",
    label: "Petrol",
    emoji: "⛽",
    hex: "#eab308",
    pillBg: "bg-yellow-500/15",
    pillBorder: "border-yellow-500/40",
    pillText: "text-yellow-300",
  },
  {
    value: "Ghar",
    label: "Ghar",
    emoji: "🏠",
    hex: "#22c55e",
    pillBg: "bg-emerald-500/15",
    pillBorder: "border-emerald-500/40",
    pillText: "text-emerald-300",
  },
  {
    value: "Bills",
    label: "Bills",
    emoji: "⚡",
    hex: "#38bdf8",
    pillBg: "bg-sky-500/15",
    pillBorder: "border-sky-500/40",
    pillText: "text-sky-300",
  },
  {
    value: "Shopping",
    label: "Shopping",
    emoji: "🛍️",
    hex: "#ec4899",
    pillBg: "bg-pink-500/15",
    pillBorder: "border-pink-500/40",
    pillText: "text-pink-300",
  },
  {
    value: "Medical",
    label: "Medical",
    emoji: "💊",
    hex: "#ef4444",
    pillBg: "bg-rose-500/15",
    pillBorder: "border-rose-500/40",
    pillText: "text-rose-300",
  },
  {
    value: "Other",
    label: "Other",
    emoji: "📦",
    hex: "#94a3b8",
    pillBg: "bg-slate-500/15",
    pillBorder: "border-slate-500/40",
    pillText: "text-slate-300",
  },
];

export const EXPENSE_CATEGORY_MAP: Record<
  ExpenseCategory,
  ExpenseCategoryMeta
> = EXPENSE_CATEGORIES.reduce(
  (acc, item) => {
    acc[item.value] = item;
    return acc;
  },
  {} as Record<ExpenseCategory, ExpenseCategoryMeta>
);

export const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
