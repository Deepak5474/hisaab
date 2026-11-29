export type AttendanceStatus =
  | "present"
  | "absent"
  | "leave"
  | "half_day"
  | "holiday";

export interface AttendanceRecord {
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  note?: string;
  updatedAt: string;
}

export interface StaffMember {
  id: string;
  name: string;
  mobile?: string;
  monthlySalary?: number | null;
  createdAt: string;
  updatedAt: string;
}

export type ExpenseCategory =
  | "Khana"
  | "Petrol"
  | "Ghar"
  | "Bills"
  | "Shopping"
  | "Medical"
  | "Other";

export interface ExpenseRecord {
  id: string;
  amount: number;
  category: ExpenseCategory;
  date: string; // YYYY-MM-DD
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StaffMonthSummary {
  staffId: string;
  staffName: string;
  mobile?: string;
  monthlySalary: number | null;
  monthKey: string;
  daysInMonth: number;
  present: number;
  absent: number;
  leave: number;
  halfDay: number;
  holiday: number;
  workingDays: number;
  payableAmount: number | null;
}

export interface SecurityConfig {
  ownerName: string;
  appPinHash: string;
  appPinSalt: string;
  adminPinHash: string;
  adminPinSalt: string;
  recoveryCodeHash: string;
  recoveryCodeSalt: string;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceChangeLogEntry {
  id: string;
  dateEdited: string; // YYYY-MM-DD
  staffId: string;
  staffName: string;
  oldStatus: string;
  newStatus: string;
  changedAt: string; // ISO timestamp
}

export interface HisaabData {
  version: 3;
  staff: StaffMember[];
  staffAttendance: Record<string, Record<string, AttendanceRecord>>;
  expenses: ExpenseRecord[];
  monthlyBudget: number | null;
  security: SecurityConfig | null;
  changeLog: AttendanceChangeLogEntry[];
}

export type AppTab = "attendance" | "staff" | "kharcha" | "settings";
