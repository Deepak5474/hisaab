import { computeAllStaffMonthSummaries } from "@/lib/attendance";
import { ATTENDANCE_STATUS_MAP, EXPENSE_CATEGORIES } from "@/lib/constants";
import { getTodayKey } from "@/lib/format";
import {
  AdminProfile,
  AdvanceRecord,
  AppLanguage,
  AppTheme,
  AttendanceChangeLogEntry,
  AttendanceRecord,
  AttendanceStatus,
  BonusRecord,
  ExpenseCategory,
  ExpenseRecord,
  HisaabData,
  OvertimeRecord,
  SalaryType,
  SecurityConfig,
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
    salaryType: "monthly",
    monthlySalary: null,
    dailyRate: null,
    holidayPaid: true,
    overtimeRate: null,
    createdAt: now,
    updatedAt: now,
  };
}

export const EPOCH_ISO = "1970-01-01T00:00:00.000Z";

export const EMPTY_HISAAB_DATA: HisaabData = {
  version: 8,
  updatedAt: EPOCH_ISO,
  staff: [createDefaultMainStaff()],
  staffAttendance: {
    [DEFAULT_MAIN_STAFF_ID]: {},
  },
  advances: [],
  overtimeEntries: [],
  bonusEntries: [],
  expenses: [],
  monthlyBudget: null,
  security: null,
  profile: {
    ownerName: "Owner",
    businessName: undefined,
    mobile: undefined,
    photoDataUrl: undefined,
    updatedAt: EPOCH_ISO,
  },
  changeLog: [],
  language: "hinglish",
  reminderTime: "19:00",
  theme: "dark_green",
};

const VALID_THEMES = new Set<AppTheme>([
  "dark_green",
  "light",
  "royal_blue",
  "kesariya",
  "ios_glass",
]);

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

function sanitizeSecurityConfig(raw: unknown): SecurityConfig | null {
  if (!raw || typeof raw !== "object") return null;
  const sec = raw as Record<string, unknown>;
  const ownerName =
    typeof sec.ownerName === "string" ? sec.ownerName.trim() : "";
  const appPinHash =
    typeof sec.appPinHash === "string" ? sec.appPinHash.trim() : "";
  const appPinSalt =
    typeof sec.appPinSalt === "string" ? sec.appPinSalt.trim() : "";
  const adminPinHash =
    typeof sec.adminPinHash === "string" ? sec.adminPinHash.trim() : "";
  const adminPinSalt =
    typeof sec.adminPinSalt === "string" ? sec.adminPinSalt.trim() : "";
  const recoveryCodeHash =
    typeof sec.recoveryCodeHash === "string" ? sec.recoveryCodeHash.trim() : "";
  const recoveryCodeSalt =
    typeof sec.recoveryCodeSalt === "string" ? sec.recoveryCodeSalt.trim() : "";

  if (
    !ownerName ||
    !appPinHash ||
    !appPinSalt ||
    !adminPinHash ||
    !adminPinSalt ||
    !recoveryCodeHash ||
    !recoveryCodeSalt
  ) {
    return null;
  }

  const now = new Date().toISOString();
  return {
    ownerName,
    appPinHash,
    appPinSalt,
    adminPinHash,
    adminPinSalt,
    recoveryCodeHash,
    recoveryCodeSalt,
    createdAt: typeof sec.createdAt === "string" ? sec.createdAt : now,
    updatedAt: typeof sec.updatedAt === "string" ? sec.updatedAt : now,
  };
}

function sanitizeAdminProfile(
  raw: unknown,
  security: SecurityConfig | null
): AdminProfile {
  const now = new Date().toISOString();
  const fallbackOwner = security?.ownerName || "Owner";

  if (!raw || typeof raw !== "object") {
    return {
      ownerName: fallbackOwner,
      businessName: undefined,
      mobile: undefined,
      photoDataUrl: undefined,
      updatedAt: now,
    };
  }

  const p = raw as Record<string, unknown>;
  const ownerName =
    typeof p.ownerName === "string" && p.ownerName.trim()
      ? p.ownerName.trim()
      : fallbackOwner;
  const businessName =
    typeof p.businessName === "string" && p.businessName.trim()
      ? p.businessName.trim()
      : undefined;
  const mobile =
    typeof p.mobile === "string" && p.mobile.trim()
      ? p.mobile.trim()
      : undefined;
  const photoDataUrl =
    typeof p.photoDataUrl === "string" && p.photoDataUrl.startsWith("data:image/")
      ? p.photoDataUrl
      : undefined;

  return {
    ownerName,
    businessName,
    mobile,
    photoDataUrl,
    updatedAt: typeof p.updatedAt === "string" ? p.updatedAt : now,
  };
}

function sanitizeChangeLog(raw: unknown): AttendanceChangeLogEntry[] {
  if (!Array.isArray(raw)) return [];
  const clean: AttendanceChangeLogEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const entry = item as Record<string, unknown>;
    if (
      !isDateKey(entry.dateEdited) ||
      typeof entry.staffName !== "string" ||
      typeof entry.oldStatus !== "string" ||
      typeof entry.newStatus !== "string"
    ) {
      continue;
    }
    clean.push({
      id:
        typeof entry.id === "string" && entry.id.trim()
          ? entry.id
          : `log-${Math.random().toString(36).slice(2, 9)}`,
      dateEdited: entry.dateEdited,
      staffId:
        typeof entry.staffId === "string" ? entry.staffId : DEFAULT_MAIN_STAFF_ID,
      staffName: entry.staffName,
      oldStatus: entry.oldStatus,
      newStatus: entry.newStatus,
      changedAt:
        typeof entry.changedAt === "string"
          ? entry.changedAt
          : new Date().toISOString(),
    });
  }
  return clean.slice(0, 200);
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

    if (
      parsed &&
      typeof parsed === "object" &&
      (parsed as { version?: number }).version !== 8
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

function sanitizePositiveNumber(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return Math.round(parsed * 100) / 100;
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

      const salaryType: SalaryType =
        s.salaryType === "daily" ? "daily" : "monthly";
      const holidayPaid =
        typeof s.holidayPaid === "boolean"
          ? s.holidayPaid
          : salaryType === "monthly";

      cleanStaff.push({
        id,
        name,
        mobile:
          typeof s.mobile === "string" && s.mobile.trim()
            ? s.mobile.trim()
            : undefined,
        salaryType,
        monthlySalary: sanitizePositiveNumber(s.monthlySalary),
        dailyRate: sanitizePositiveNumber(s.dailyRate),
        holidayPaid,
        overtimeRate: sanitizePositiveNumber(s.overtimeRate),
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

  if (obj.staffAttendance && typeof obj.staffAttendance === "object") {
    for (const [staffId, rawRecords] of Object.entries(
      obj.staffAttendance as Record<string, unknown>
    )) {
      if (!seenStaffIds.has(staffId)) continue;
      cleanStaffAttendance[staffId] = sanitizeAttendanceMap(rawRecords);
    }
  }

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

  // Advances
  const cleanAdvances: AdvanceRecord[] = [];
  if (Array.isArray(obj.advances)) {
    for (const item of obj.advances) {
      if (!item || typeof item !== "object") continue;
      const adv = item as Record<string, unknown>;
      const staffId = typeof adv.staffId === "string" ? adv.staffId : "";
      if (!seenStaffIds.has(staffId)) continue;
      const amount = sanitizePositiveNumber(adv.amount);
      if (amount === null || !isDateKey(adv.date)) continue;
      cleanAdvances.push({
        id:
          typeof adv.id === "string" && adv.id.trim()
            ? adv.id
            : `adv-${Math.random().toString(36).slice(2, 9)}`,
        staffId,
        amount,
        date: adv.date,
        note:
          typeof adv.note === "string" && adv.note.trim()
            ? adv.note.trim()
            : undefined,
        createdAt: typeof adv.createdAt === "string" ? adv.createdAt : now,
        updatedAt: typeof adv.updatedAt === "string" ? adv.updatedAt : now,
      });
    }
  }

  // Overtime entries
  const cleanOvertime: OvertimeRecord[] = [];
  if (Array.isArray(obj.overtimeEntries)) {
    for (const item of obj.overtimeEntries) {
      if (!item || typeof item !== "object") continue;
      const ot = item as Record<string, unknown>;
      const staffId = typeof ot.staffId === "string" ? ot.staffId : "";
      if (!seenStaffIds.has(staffId)) continue;
      const hours = sanitizePositiveNumber(ot.hours);
      const ratePerHour = sanitizePositiveNumber(ot.ratePerHour);
      if (hours === null || ratePerHour === null || !isDateKey(ot.date)) continue;
      const amount =
        sanitizePositiveNumber(ot.amount) ??
        Math.round(hours * ratePerHour * 100) / 100;
      cleanOvertime.push({
        id:
          typeof ot.id === "string" && ot.id.trim()
            ? ot.id
            : `ot-${Math.random().toString(36).slice(2, 9)}`,
        staffId,
        hours,
        ratePerHour,
        amount,
        date: ot.date,
        note:
          typeof ot.note === "string" && ot.note.trim()
            ? ot.note.trim()
            : undefined,
        createdAt: typeof ot.createdAt === "string" ? ot.createdAt : now,
        updatedAt: typeof ot.updatedAt === "string" ? ot.updatedAt : now,
      });
    }
  }

  // Bonus entries
  const cleanBonus: BonusRecord[] = [];
  if (Array.isArray(obj.bonusEntries)) {
    for (const item of obj.bonusEntries) {
      if (!item || typeof item !== "object") continue;
      const b = item as Record<string, unknown>;
      const staffId = typeof b.staffId === "string" ? b.staffId : "";
      if (!seenStaffIds.has(staffId)) continue;
      const amount = sanitizePositiveNumber(b.amount);
      if (amount === null || !isDateKey(b.date)) continue;
      cleanBonus.push({
        id:
          typeof b.id === "string" && b.id.trim()
            ? b.id
            : `bon-${Math.random().toString(36).slice(2, 9)}`,
        staffId,
        amount,
        date: b.date,
        note:
          typeof b.note === "string" && b.note.trim()
            ? b.note.trim()
            : undefined,
        createdAt: typeof b.createdAt === "string" ? b.createdAt : now,
        updatedAt: typeof b.updatedAt === "string" ? b.updatedAt : now,
      });
    }
  }

  // Expenses
  const cleanExpenses: ExpenseRecord[] = [];
  if (Array.isArray(obj.expenses)) {
    for (const item of obj.expenses) {
      if (!item || typeof item !== "object") continue;
      const exp = item as Record<string, unknown>;
      const amount = sanitizePositiveNumber(exp.amount);
      if (amount === null || !isDateKey(exp.date)) continue;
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
        amount,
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

  const language: AppLanguage =
    obj.language === "hindi" ? "hindi" : "hinglish";

  const reminderTime =
    typeof obj.reminderTime === "string" &&
    /^\d{2}:\d{2}$/.test(obj.reminderTime)
      ? obj.reminderTime
      : "19:00";

  const theme: AppTheme =
    typeof obj.theme === "string" && VALID_THEMES.has(obj.theme as AppTheme)
      ? (obj.theme as AppTheme)
      : "dark_green";

  const cleanSecurity = sanitizeSecurityConfig(obj.security);
  const cleanProfile = sanitizeAdminProfile(obj.profile, cleanSecurity);

  const hasMeaningfulExistingData =
    Boolean(cleanSecurity) ||
    cleanExpenses.length > 0 ||
    cleanAdvances.length > 0 ||
    cleanOvertime.length > 0 ||
    cleanBonus.length > 0 ||
    cleanStaff.length > 1 ||
    Object.values(cleanStaffAttendance).some((m) => Object.keys(m).length > 0);

  let updatedAt = EPOCH_ISO;
  if (typeof obj.updatedAt === "string" && !Number.isNaN(Date.parse(obj.updatedAt))) {
    updatedAt = obj.updatedAt;
  } else if (hasMeaningfulExistingData) {
    updatedAt = now;
  }

  return {
    version: 8,
    updatedAt,
    staff: cleanStaff,
    staffAttendance: cleanStaffAttendance,
    advances: cleanAdvances,
    overtimeEntries: cleanOvertime,
    bonusEntries: cleanBonus,
    expenses: cleanExpenses,
    monthlyBudget: sanitizePositiveNumber(obj.monthlyBudget),
    security: cleanSecurity,
    profile: cleanProfile,
    changeLog: sanitizeChangeLog(obj.changeLog),
    language,
    reminderTime,
    theme,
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
  for (const adv of data.advances) monthKeys.add(adv.date.slice(0, 7));
  for (const ot of data.overtimeEntries) monthKeys.add(ot.date.slice(0, 7));
  for (const b of data.bonusEntries) monthKeys.add(b.date.slice(0, 7));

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
  const staffNameMap = new Map(data.staff.map((s) => [s.id, s.name]));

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

  const monthAdvances = data.advances
    .filter((a) => a.date.startsWith(monthKey))
    .sort((a, b) => a.date.localeCompare(b.date));

  const monthOvertime = data.overtimeEntries
    .filter((o) => o.date.startsWith(monthKey))
    .sort((a, b) => a.date.localeCompare(b.date));

  const monthBonuses = data.bonusEntries
    .filter((b) => b.date.startsWith(monthKey))
    .sort((a, b) => a.date.localeCompare(b.date));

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
  lines.push(
    csvRow(["Total Final Payable (INR)", Math.round(totalPayable * 100) / 100])
  );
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
      "Salary Type",
      "Rate (INR)",
      "Holiday Paid",
      "OT Rate (INR/hr)",
      "Days in Month",
      "Present",
      "Half Day (0.5)",
      "Absent",
      "Leave",
      "Holiday",
      "Working Days",
      "Earned Salary (INR)",
      "Overtime Hours",
      "Overtime (INR)",
      "Bonus (INR)",
      "Advance Deducted (INR)",
      "Final Payable (INR)",
    ])
  );
  for (const summary of staffSummaries) {
    lines.push(
      csvRow([
        summary.staffName,
        summary.mobile ?? "",
        summary.salaryType === "daily" ? "Per Day" : "Monthly",
        summary.salaryRate !== null ? summary.salaryRate : "Not Set",
        summary.holidayPaid ? "Yes" : "No",
        summary.overtimeRate !== null ? summary.overtimeRate : "Not Set",
        summary.daysInMonth,
        summary.present,
        summary.halfDay,
        summary.absent,
        summary.leave,
        summary.holiday,
        summary.workingDays,
        summary.earnedSalary !== null ? summary.earnedSalary : "Not Set",
        summary.overtimeHours,
        summary.overtimeTotal,
        summary.bonusTotal,
        summary.advanceTotal,
        summary.payableAmount !== null ? summary.payableAmount : "Not Set",
      ])
    );
  }

  lines.push("");
  lines.push(csvRow(["ADVANCE / UDHAAR"]));
  lines.push(csvRow(["Date", "Staff Name", "Amount (INR)", "Note"]));
  if (monthAdvances.length === 0) {
    lines.push(csvRow(["No advance entries", "", 0, ""]));
  } else {
    for (const adv of monthAdvances) {
      lines.push(
        csvRow([
          adv.date,
          staffNameMap.get(adv.staffId) ?? "Staff",
          adv.amount,
          adv.note ?? "",
        ])
      );
    }
  }

  lines.push("");
  lines.push(csvRow(["OVERTIME & BONUS"]));
  lines.push(
    csvRow(["Date", "Staff Name", "Type", "Hours", "Rate (INR/hr)", "Amount (INR)", "Note"])
  );
  if (monthOvertime.length === 0 && monthBonuses.length === 0) {
    lines.push(csvRow(["No overtime or bonus entries", "", "", "", "", 0, ""]));
  } else {
    for (const ot of monthOvertime) {
      lines.push(
        csvRow([
          ot.date,
          staffNameMap.get(ot.staffId) ?? "Staff",
          "Overtime",
          ot.hours,
          ot.ratePerHour,
          ot.amount,
          ot.note ?? "",
        ])
      );
    }
    for (const bon of monthBonuses) {
      lines.push(
        csvRow([
          bon.date,
          staffNameMap.get(bon.staffId) ?? "Staff",
          "Bonus",
          "",
          "",
          bon.amount,
          bon.note ?? "",
        ])
      );
    }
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

  return "\uFEFF" + lines.join("\r\n");
}
