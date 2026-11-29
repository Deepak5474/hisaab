import { computeAllStaffMonthSummaries } from "@/lib/attendance";
import { ATTENDANCE_STATUS_MAP, EXPENSE_CATEGORIES } from "@/lib/constants";
import { getTodayKey } from "@/lib/format";
import {
  AttendanceRecord,
  AttendanceStatus,
  ExpenseCategory,
  ExpenseRecord,
  HisaabData,
  StaffMember,
  StaffMonthSummary,
} from "@/types/hisaab";

const STORAGE_KEY = "hisaab_app_data_v1";
export const DEFAULT_MAIN_STAFF_ID = "staff-main";

export function createDefaultMainStaff(): StaffMember {
  const now = new Date().toISOString();
  return {
    id: DEFAULT_MAIN_STAFF_ID,
    name: "Main",
    mobile: undefined,
    monthlySalary: null,
    createdAt: now,
    updatedAt: now,
  };
}

export const EMPTY_HISAAB_DATA: HisaabData = {
  version: 2,
  staff: [createDefaultMainStaff()],
  staffAttendance: {
    [DEFAULT_MAIN_STAFF_ID]: {},
  },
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

function sanitizeAttendanceMap(
  rawMap: unknown
): Record<string, AttendanceRecord> {
  const clean: Record<string, AttendanceRecord> = {};
  if (!rawMap || typeof rawMap !== "object") return clean;

  for (const [key, val] of Object.entries(rawMap as Record<string, unknown>)) {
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
    clean[date] = {
      date,
      status: rec.status as AttendanceStatus,
      note:
        typeof rec.note === "string" && rec.note.trim()
          ? rec.note.trim()
          : undefined,
      updatedAt:
        typeof rec.updatedAt === "string"
          ? rec.updatedAt
          : new Date().toISOString(),
    };
  }
  return clean;
}

export function loadHisaabData(): HisaabData {
  if (typeof window === "undefined") {
    return EMPTY_HISAAB_DATA;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_HISAAB_DATA;
    const parsed = JSON.parse(raw);
    const sanitized = sanitizeHisaabData(parsed);

    // If stored data was v1 (had top-level attendance instead of staffAttendance), persist migrated v2 safely
    if (
      parsed &&
      typeof parsed === "object" &&
      (!("staff" in parsed) || (parsed as { version?: number }).version !== 2)
    ) {
      saveHisaabData(sanitized);
    }

    return sanitized;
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
  const now = new Date().toISOString();

  // Sanitize staff list; migrate v1 if missing
  const cleanStaff: StaffMember[] = [];
  const seenStaffIds = new Set<string>();

  if (Array.isArray(obj.staff)) {
    for (const item of obj.staff) {
      if (!item || typeof item !== "object") continue;
      const s = item as Record<string, unknown>;
      const name = typeof s.name === "string" ? s.name.trim() : "";
      if (!name) continue;
      const id =
        typeof s.id === "string" && s.id.trim()
          ? s.id.trim()
          : `staff-${Math.random().toString(36).slice(2, 9)}`;
      if (seenStaffIds.has(id)) continue;
      seenStaffIds.add(id);

      let monthlySalary: number | null = null;
      if (s.monthlySalary !== null && s.monthlySalary !== undefined) {
        const parsedSalary = Number(s.monthlySalary);
        if (Number.isFinite(parsedSalary) && parsedSalary > 0) {
          monthlySalary = Math.round(parsedSalary * 100) / 100;
        }
      }

      cleanStaff.push({
        id,
        name,
        mobile:
          typeof s.mobile === "string" && s.mobile.trim()
            ? s.mobile.trim()
            : undefined,
        monthlySalary,
        createdAt: typeof s.createdAt === "string" ? s.createdAt : now,
        updatedAt: typeof s.updatedAt === "string" ? s.updatedAt : now,
      });
    }
  }

  if (cleanStaff.length === 0) {
    cleanStaff.push(createDefaultMainStaff());
    seenStaffIds.add(DEFAULT_MAIN_STAFF_ID);
  }

  const cleanStaffAttendance: Record<
    string,
    Record<string, AttendanceRecord>
  > = {};

  for (const member of cleanStaff) {
    cleanStaffAttendance[member.id] = {};
  }

  // Case A: v2 staffAttendance map
  if (obj.staffAttendance && typeof obj.staffAttendance === "object") {
    for (const [staffId, rawRecords] of Object.entries(
      obj.staffAttendance as Record<string, unknown>
    )) {
      if (!seenStaffIds.has(staffId)) continue;
      cleanStaffAttendance[staffId] = sanitizeAttendanceMap(rawRecords);
    }
  }

  // Case B: v1 flat attendance object -> safely move to "Main" (or first staff member)
  if (obj.attendance && typeof obj.attendance === "object") {
    const legacyRecords = sanitizeAttendanceMap(obj.attendance);
    if (Object.keys(legacyRecords).length > 0) {
      const targetId = seenStaffIds.has(DEFAULT_MAIN_STAFF_ID)
        ? DEFAULT_MAIN_STAFF_ID
        : cleanStaff[0].id;
      cleanStaffAttendance[targetId] = {
        ...legacyRecords,
        ...cleanStaffAttendance[targetId],
      };
    }
  }

  // Sanitize expenses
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
    version: 2,
    staff: cleanStaff,
    staffAttendance: cleanStaffAttendance,
    expenses: cleanExpenses,
    monthlyBudget,
  };
}

export interface HisaabBackupPayload extends HisaabData {
  exportedAt: string;
  staffSummary: Record<string, StaffMonthSummary[]>;
}

export function buildJsonBackupPayload(data: HisaabData): HisaabBackupPayload {
  const monthKeys = new Set<string>();
  monthKeys.add(getTodayKey().slice(0, 7));

  for (const recordsMap of Object.values(data.staffAttendance)) {
    for (const rec of Object.values(recordsMap)) {
      monthKeys.add(rec.date.slice(0, 7));
    }
  }

  const staffSummary: Record<string, StaffMonthSummary[]> = {};
  for (const monthKey of Array.from(monthKeys).sort()) {
    staffSummary[monthKey] = computeAllStaffMonthSummaries(data, monthKey);
  }

  return {
    ...data,
    exportedAt: new Date().toISOString(),
    staffSummary,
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
  const staffSummaries = computeAllStaffMonthSummaries(data, monthKey);

  const attendanceRows: Array<{
    date: string;
    staffName: string;
    statusLabel: string;
    note: string;
  }> = [];

  for (const member of data.staff) {
    const recordsMap = data.staffAttendance[member.id] ?? {};
    for (const rec of Object.values(recordsMap)) {
      if (!rec.date.startsWith(monthKey)) continue;
      attendanceRows.push({
        date: rec.date,
        staffName: member.name,
        statusLabel: ATTENDANCE_STATUS_MAP[rec.status].label,
        note: rec.note ?? "",
      });
    }
  }

  attendanceRows.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.staffName.localeCompare(b.staffName);
  });

  const expenseRows = data.expenses
    .filter((exp) => exp.date.startsWith(monthKey))
    .sort((a, b) => a.date.localeCompare(b.date));

  const totalKharcha = expenseRows.reduce((sum, item) => sum + item.amount, 0);
  const totalPayable = staffSummaries.reduce(
    (sum, s) => sum + (s.payableAmount ?? 0),
    0
  );

  const lines: string[] = [];
  lines.push(csvRow(["Hisaab Monthly Report", monthKey]));
  lines.push("");
  lines.push(csvRow(["OVERALL SUMMARY", "VALUE"]));
  lines.push(csvRow(["Total Staff", data.staff.length]));
  lines.push(csvRow(["Total Staff Payable (INR)", Math.round(totalPayable * 100) / 100]));
  lines.push(csvRow(["Total Kharcha (INR)", totalKharcha]));
  lines.push(
    csvRow([
      "Monthly Budget (INR)",
      data.monthlyBudget !== null ? data.monthlyBudget : "Not Set",
    ])
  );

  lines.push("");
  lines.push(csvRow(["STAFF SUMMARY"]));
  lines.push(
    csvRow([
      "Staff Name",
      "Mobile",
      "Monthly Salary (INR)",
      "Days in Month",
      "Present",
      "Half Day (0.5)",
      "Absent",
      "Leave",
      "Holiday (Paid)",
      "Working Days",
      "Payable Amount (INR)",
    ])
  );
  for (const summary of staffSummaries) {
    lines.push(
      csvRow([
        summary.staffName,
        summary.mobile ?? "",
        summary.monthlySalary !== null ? summary.monthlySalary : "Not Set",
        summary.daysInMonth,
        summary.present,
        summary.halfDay,
        summary.absent,
        summary.leave,
        summary.holiday,
        summary.workingDays,
        summary.payableAmount !== null ? summary.payableAmount : "Not Set",
      ])
    );
  }

  lines.push("");
  lines.push(csvRow(["ATTENDANCE"]));
  lines.push(csvRow(["Date", "Staff Name", "Status", "Note"]));
  if (attendanceRows.length === 0) {
    lines.push(csvRow(["No attendance entries", "", "", ""]));
  } else {
    for (const row of attendanceRows) {
      lines.push(csvRow([row.date, row.staffName, row.statusLabel, row.note]));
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
