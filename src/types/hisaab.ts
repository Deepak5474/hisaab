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

export interface HisaabData {
  version: 2;
  staff: StaffMember[];
  staffAttendance: Record<string, Record<string, AttendanceRecord>>;
  expenses: ExpenseRecord[];
  monthlyBudget: number | null;
}

export type AppTab = "attendance" | "staff" | "kharcha" | "settings";
