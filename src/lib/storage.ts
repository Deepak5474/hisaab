import { ATTENDANCE_STATUS_MAP, EXPENSE_CATEGORIES } from "@/lib/constants";
import {
  AttendanceRecord,
  AttendanceStatus,
  ExpenseCategory,
  ExpenseRecord,
  HisaabData,
} from "@/types/hisaab";

const STORAGE_KEY = "hisaab_app_data_v1";

export const EMPTY_HISAAB_DATA: HisaabData = {
  version: 1,
  attendance: {},
  expenses: [],
  monthlyBudget: null,
};

const VALID_STATUSES = new Set<AttendanceStatus>([
  "present",
  "absent",
  "leave",
  "half_day",
  "holiday",
]);

const VALID_CATEGORIES = new Set<ExpenseCategory>(
  EXPENSE_CATEGORIES.map((c) => c.value)
);

function isDateKey(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function loadHisaabData(): HisaabData {
  if (typeof window === "undefined") {
    return EMPTY_HISAAB_DATA;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_HISAAB_DATA;
    const parsed = JSON.parse(raw);
    return sanitizeHisaabData(parsed);
  } catch {
    return EMPTY_HISAAB_DATA;
  }
}

export function saveHisaabData(data: HisaabData): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function clearHisaabData(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function sanitizeHisaabData(raw: unknown): HisaabData {
  if (!raw || typeof raw !== "object") {
    throw new Error("Backup file format sahi nahi hai.");
  }

  const obj = raw as Record<string, unknown>;
  const cleanAttendance: Record<string, AttendanceRecord> = {};

  if (obj.attendance && typeof obj.attendance === "object") {
    for (const [key, val] of Object.entries(
      obj.attendance as Record<string, unknown>
    )) {
      if (!val || typeof val !== "object") continue;
      const rec = val as Record<string, unknown>;
      const date = isDateKey(rec.date) ? rec.date : isDateKey(key) ? key : null;
      if (!date) continue;
      if (
        typeof rec.status !== "string" ||
        !VALID_STATUSES.has(rec.status as AttendanceStatus)
      ) {
        continue;
      }
      cleanAttendance[date] = {
        date,
        status: rec.status as AttendanceStatus,
        note: typeof rec.note === "string" && rec.note.trim() ? rec.note.trim() : undefined,
        updatedAt:
          typeof rec.updatedAt === "string"
            ? rec.updatedAt
            : new Date().toISOString(),
      };
    }
  }

  const cleanExpenses: ExpenseRecord[] = [];
  if (Array.isArray(obj.expenses)) {
    for (const item of obj.expenses) {
      if (!item || typeof item !== "object") continue;
      const exp = item as Record<string, unknown>;
      const amount = Number(exp.amount);
      if (!Number.isFinite(amount) || amount <= 0) continue;
      if (!isDateKey(exp.date)) continue;
      const category: ExpenseCategory =
        typeof exp.category === "string" &&
        VALID_CATEGORIES.has(exp.category as ExpenseCategory)
          ? (exp.category as ExpenseCategory)
          : "Other";

      const now = new Date().toISOString();
      cleanExpenses.push({
        id:
          typeof exp.id === "string" && exp.id.trim()
            ? exp.id
            : `${exp.date}-${Math.random().toString(36).slice(2, 9)}`,
        amount: Math.round(amount * 100) / 100,
        category,
        date: exp.date,
        note:
          typeof exp.note === "string" && exp.note.trim()
            ? exp.note.trim()
            : undefined,
        createdAt: typeof exp.createdAt === "string" ? exp.createdAt : now,
        updatedAt: typeof exp.updatedAt === "string" ? exp.updatedAt : now,
      });
    }
  }

  let monthlyBudget: number | null = null;
  if (obj.monthlyBudget !== null && obj.monthlyBudget !== undefined) {
    const parsedBudget = Number(obj.monthlyBudget);
    if (Number.isFinite(parsedBudget) && parsedBudget > 0) {
      monthlyBudget = Math.round(parsedBudget * 100) / 100;
    }
  }

  return {
    version: 1,
    attendance: cleanAttendance,
    expenses: cleanExpenses,
    monthlyBudget,
  };
}

function escapeCsvCell(value: string | number): string {
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function csvRow(cells: Array<string | number>): string {
  return cells.map(escapeCsvCell).join(",");
}

export function buildMonthCsv(data: HisaabData, monthKey: string): string {
  const attendanceRows = Object.values(data.attendance)
    .filter((rec) => rec.date.startsWith(monthKey))
    .sort((a, b) => a.date.localeCompare(b.date));

  const expenseRows = data.expenses
    .filter((exp) => exp.date.startsWith(monthKey))
    .sort((a, b) => a.date.localeCompare(b.date));

  const counts = {
    present: 0,
    absent: 0,
    leave: 0,
    half_day: 0,
    holiday: 0,
  };

  for (const rec of attendanceRows) {
    counts[rec.status] += 1;
  }

  const totalWorkingDays = counts.present + counts.half_day * 0.5;
  const totalKharcha = expenseRows.reduce((sum, item) => sum + item.amount, 0);

  const lines: string[] = [];
  lines.push(csvRow(["Hisaab Monthly Report", monthKey]));
  lines.push("");
  lines.push(csvRow(["SUMMARY", "VALUE"]));
  lines.push(csvRow(["Present Days", counts.present]));
  lines.push(csvRow(["Absent Days", counts.absent]));
  lines.push(csvRow(["Leave Days", counts.leave]));
  lines.push(csvRow(["Half Days (0.5 each)", counts.half_day]));
  lines.push(csvRow(["Holidays / Week Off", counts.holiday]));
  lines.push(csvRow(["Total Working Days", totalWorkingDays]));
  lines.push(csvRow(["Total Kharcha (INR)", totalKharcha]));
  lines.push(
    csvRow([
      "Monthly Budget (INR)",
      data.monthlyBudget !== null ? data.monthlyBudget : "Not Set",
    ])
  );

  lines.push("");
  lines.push(csvRow(["ATTENDANCE"]));
  lines.push(csvRow(["Date", "Status", "Note"]));
  if (attendanceRows.length === 0) {
    lines.push(csvRow(["No attendance entries", "", ""]));
  } else {
    for (const rec of attendanceRows) {
      lines.push(
        csvRow([
          rec.date,
          ATTENDANCE_STATUS_MAP[rec.status].label,
          rec.note ?? "",
        ])
      );
    }
  }

  lines.push("");
  lines.push(csvRow(["KHARCHA (EXPENSES)"]));
  lines.push(csvRow(["Date", "Category", "Amount (INR)", "Note"]));
  if (expenseRows.length === 0) {
    lines.push(csvRow(["No expenses", "", 0, ""]));
  } else {
    for (const exp of expenseRows) {
      lines.push(csvRow([exp.date, exp.category, exp.amount, exp.note ?? ""]));
    }
  }

  // UTF-8 BOM so Microsoft Excel opens Rupee symbol and text cleanly
  return "\uFEFF" + lines.join("\r\n");
}
