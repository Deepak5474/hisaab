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

export type SalaryType = "monthly" | "daily";

export interface StaffMember {
  id: string;
  name: string;
  mobile?: string;
  salaryType: SalaryType;
  monthlySalary?: number | null;
  dailyRate?: number | null;
  holidayPaid: boolean;
  overtimeRate?: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdvanceRecord {
  id: string;
  staffId: string;
  amount: number;
  date: string; // YYYY-MM-DD
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OvertimeRecord {
  id: string;
  staffId: string;
  hours: number;
  ratePerHour: number;
  amount: number;
  date: string; // YYYY-MM-DD
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BonusRecord {
  id: string;
  staffId: string;
  amount: number;
  date: string; // YYYY-MM-DD
  note?: string;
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
  salaryType: SalaryType;
  salaryRate: number | null;
  monthlySalary: number | null;
  dailyRate: number | null;
  holidayPaid: boolean;
  overtimeRate: number | null;
  monthKey: string;
  daysInMonth: number;
  present: number;
  absent: number;
  leave: number;
  halfDay: number;
  holiday: number;
  workingDays: number;
  earnedSalary: number | null;
  overtimeHours: number;
  overtimeTotal: number;
  bonusTotal: number;
  advanceTotal: number;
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

export interface AdminProfile {
  ownerName: string;
  businessName?: string;
  mobile?: string;
  photoDataUrl?: string;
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

export type AppLanguage = "hinglish" | "hindi";

export type AppTheme =
  | "dark_green"
  | "light"
  | "royal_blue"
  | "kesariya"
  | "ios_glass";

export type SyncStatus = "synced" | "syncing" | "offline";

export type SubscriptionStatus = "trial" | "active" | "expired";

export interface SubscriptionRecord {
  user_id: string;
  email: string | null;
  status: SubscriptionStatus;
  trial_ends_at: string | null;
  paid_until: string | null;
  updated_at: string | null;
}

export interface PlanSummary {
  state: SubscriptionStatus;
  endAtIso: string | null;
  daysLeft: number;
  isExpiringSoon: boolean;
  isAdmin: boolean;
  fromCache: boolean;
}

export interface HisaabData {
  version: 8;
  updatedAt: string; // ISO timestamp for last-write-wins cloud sync
  staff: StaffMember[];
  staffAttendance: Record<string, Record<string, AttendanceRecord>>;
  advances: AdvanceRecord[];
  overtimeEntries: OvertimeRecord[];
  bonusEntries: BonusRecord[];
  expenses: ExpenseRecord[];
  monthlyBudget: number | null;
  security: SecurityConfig | null;
  profile: AdminProfile;
  changeLog: AttendanceChangeLogEntry[];
  language: AppLanguage;
  reminderTime: string; // HH:mm (24h, default "19:00")
  theme: AppTheme;
}

export type AppTab = "attendance" | "staff" | "kharcha";
