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

export interface HisaabData {
  version: 1;
  attendance: Record<string, AttendanceRecord>;
  expenses: ExpenseRecord[];
  monthlyBudget: number | null;
}

export type AppTab = "attendance" | "kharcha" | "settings";
