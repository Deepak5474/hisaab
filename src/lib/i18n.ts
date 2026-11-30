import { AppLanguage, AttendanceStatus, ExpenseCategory } from "@/types/hisaab";

export interface AppStrings {
  // Navigation & Header
  navAttendance: string;
  navStaff: string;
  navKharcha: string;
  navSettings: string;
  offlineBadge: string;
  localSavedBadge: string;
  syncedBadge: string;
  syncingBadge: string;
  tabAttendanceTitle: string;
  tabAttendanceSubtitle: string;
  tabStaffTitle: string;
  tabStaffSubtitle: string;
  tabKharchaTitle: string;
  tabKharchaSubtitle: string;
  tabSettingsTitle: string;
  tabSettingsSubtitle: string;

  // Daily Reminder Banner
  reminderBannerPending: (count: number) => string;
  reminderBannerAction: string;

  // Attendance Tab
  subCalendar: string;
  subHaziri: string;
  subSummary: string;
  selectStaff: string;
  todayAttendanceFor: (name: string) => string;
  tapToMarkToday: string;
  markNow: string;
  workingDaysLabel: (name: string) => string;
  workingDaysFormula: string;
  payableThisMonth: string;
  saveBtn: string;
  clearBtn: string;
  noteOptional: string;
  noteLabel: string;
  backToToday: string;

  // Aaj ki Haziri
  haziriTitle: string;
  haziriSubtitle: (dateText: string) => string;
  markedLabel: string;
  pendingLabel: string;
  haziriTip: string;

  // Month Summary
  totalPayableSalary: string;
  daysInMonth: string;
  summaryFormulaHint: (days: number) => string;
  earnedCol: string;
  otBonusCol: string;
  advanceCol: string;
  payableCol: string;
  tapRowHint: string;

  // Staff & Staff Detail
  addStaffBtn: string;
  totalStaffLabel: string;
  monthlyPayrollBase: string;
  allStaffCount: (count: number) => string;
  noSalarySet: string;
  perMonth: string;
  openStaffPage: string;
  viewCalendar: string;
  backToStaffList: string;
  advanceGivenBtn: string;
  addOvertimeBtn: string;
  addBonusBtn: string;
  salarySlipBtn: string;
  monthAdvanceTotal: string;
  advanceHistoryTitle: string;
  overtimeBonusTitle: string;
  noAdvanceHistory: string;
  noOtBonusEntries: string;
  otRateLabel: string;
  hoursLabel: string;
  ratePerHourLabel: string;
  bonusAmountLabel: string;
  salaryTypeLabel: string;
  salaryTypeMonthly: string;
  salaryTypeDaily: string;
  holidayPaidQuestion: string;
  excelBtn: string;
  pdfBtn: string;

  // Salary Slip
  slipHeading: string;
  slipOwner: string;
  slipStaff: string;
  slipMonth: string;
  slipPresent: string;
  slipHalfDay: string;
  slipAbsent: string;
  slipLeave: string;
  slipHoliday: string;
  slipWorkingDays: string;
  slipMonthlySalary: string;
  slipEarnedSalary: string;
  slipOvertime: string;
  slipBonus: string;
  slipAdvanceDeducted: string;
  slipFinalPayable: string;
  sendWhatsAppBtn: string;
  downloadImageBtn: string;

  // Kharcha Tab
  addExpenseBtn: string;
  monthTotalExpense: string;
  editBudget: string;
  setBudget: string;
  monthlyBudgetLabel: string;
  budgetCrossed: string;
  remainingBudget: string;
  categoryWiseExpense: string;
  allExpensesCount: (count: number) => string;
  noExpensesYet: string;

  // Settings Tab
  themeTitle: string;
  themeDesc: string;
  languageTitle: string;
  languageDesc: string;
  dailyReminderTitle: string;
  dailyReminderDesc: string;
  reminderTimeLabel: string;
  downloadIcsBtn: string;
  pinSecurityTitle: string;
  pinSecurityDesc: string;
  lockAppBtn: string;
  changeAppPinBtn: string;
  changeAdminPinBtn: string;
  storageSummaryTitle: string;
  changeLogTitle: string;
  csvExportTitle: string;
  csvExportDesc: string;
  jsonBackupTitle: string;
  jsonBackupDesc: string;
  clearAllTitle: string;
  clearAllBtn: string;
}

const HINGLISH: AppStrings = {
  navAttendance: "Attendance",
  navStaff: "Staff",
  navKharcha: "Kharcha",
  navSettings: "Settings",
  offlineBadge: "Offline",
  localSavedBadge: "Local Saved",
  syncedBadge: "Synced",
  syncingBadge: "Syncing...",
  tabAttendanceTitle: "Hisaab",
  tabAttendanceSubtitle: "Staff Attendance, Haziri & Salary",
  tabStaffTitle: "Staff",
  tabStaffSubtitle: "Team, Advance, OT & Salary Slip",
  tabKharchaTitle: "Kharcha",
  tabKharchaSubtitle: "Mahine ka Kharcha & Budget",
  tabSettingsTitle: "Settings",
  tabSettingsSubtitle: "Language, Reminder, PIN & Backup",

  reminderBannerPending: (count) =>
    `Aaj ki haziri baaki hai (${count} staff pending)`,
  reminderBannerAction: "Mark Karein",

  subCalendar: "Calendar",
  subHaziri: "Aaj ki Haziri",
  subSummary: "Summary",
  selectStaff: "Staff Chunein",
  todayAttendanceFor: (name) => `Aaj ki Attendance (${name})`,
  tapToMarkToday: "Tap karke aaj ka status lagayein",
  markNow: "Mark Karo",
  workingDaysLabel: (name) => `Working Days (${name})`,
  workingDaysFormula: "Present + Holiday + (Half Day × 0.5)",
  payableThisMonth: "Is Mahine ki Payable Salary",
  saveBtn: "Save Karo",
  clearBtn: "Hatao",
  noteOptional: "Note (Optional)",
  noteLabel: "Note",
  backToToday: "Aaj par wapas jao",

  haziriTitle: "Aaj ki Haziri",
  haziriSubtitle: (dateText) => `${dateText} • Sabhi staff ek saath mark karein`,
  markedLabel: "Marked",
  pendingLabel: "Pending",
  haziriTip: "Tip: Kisi button ko dobara tap karne par aaj ka status clear ho jayega.",

  totalPayableSalary: "Total Final Payable",
  daysInMonth: "Days in Month",
  summaryFormulaHint: (days) =>
    `Final = (Salary ÷ ${days}) × Working Days + OT + Bonus − Advance`,
  earnedCol: "Earned",
  otBonusCol: "OT+Bonus",
  advanceCol: "Advance",
  payableCol: "Payable",
  tapRowHint: "Kisi bhi staff row par tap karke unka Calendar dekhein.",

  addStaffBtn: "Naya Staff Add Karein",
  totalStaffLabel: "Total Staff",
  monthlyPayrollBase: "Monthly Salary Base",
  allStaffCount: (count) => `Sabhi Staff (${count})`,
  noSalarySet: "Salary set nahi",
  perMonth: "month",
  openStaffPage: "Advance / OT / Slip",
  viewCalendar: "Calendar",
  backToStaffList: "Staff List par wapas",
  advanceGivenBtn: "Advance Diya",
  addOvertimeBtn: "Overtime Add",
  addBonusBtn: "Bonus Add",
  salarySlipBtn: "Salary Slip (WhatsApp)",
  monthAdvanceTotal: "Is Mahine ka Advance",
  advanceHistoryTitle: "Advance / Udhaar History",
  overtimeBonusTitle: "Overtime & Bonus",
  noAdvanceHistory: "Abhi koi advance entry nahi hai.",
  noOtBonusEntries: "Is mahine koi overtime ya bonus nahi hai.",
  otRateLabel: "OT Rate (₹/hr)",
  hoursLabel: "Ghante (Hours)",
  ratePerHourLabel: "Rate per Hour (₹)",
  bonusAmountLabel: "Bonus Amount (₹)",
  salaryTypeLabel: "Salary Type",
  salaryTypeMonthly: "Mahina (Monthly)",
  salaryTypeDaily: "Rozana (Per Day)",
  holidayPaidQuestion: "Holiday ka paisa milega?",
  excelBtn: "Excel",
  pdfBtn: "PDF",

  slipHeading: "Salary Slip",
  slipOwner: "Owner",
  slipStaff: "Staff",
  slipMonth: "Month",
  slipPresent: "Present",
  slipHalfDay: "Half Day",
  slipAbsent: "Absent",
  slipLeave: "Leave",
  slipHoliday: "Holidays",
  slipWorkingDays: "Working Days",
  slipMonthlySalary: "Monthly Salary",
  slipEarnedSalary: "Earned Salary",
  slipOvertime: "Overtime",
  slipBonus: "Bonus",
  slipAdvanceDeducted: "Advance Deducted",
  slipFinalPayable: "Final Payable",
  sendWhatsAppBtn: "WhatsApp pe Bhejo",
  downloadImageBtn: "Download",

  addExpenseBtn: "Naya Kharcha Add Karein",
  monthTotalExpense: "Is Mahine ka Total Kharcha",
  editBudget: "Budget Edit",
  setBudget: "Budget Set Karein",
  monthlyBudgetLabel: "Mahine ka Budget",
  budgetCrossed: "Budget Cross Ho Gaya!",
  remainingBudget: "Bacha hua budget",
  categoryWiseExpense: "Category-wise Kharcha",
  allExpensesCount: (count) => `Saare Kharche (${count})`,
  noExpensesYet: "Abhi koi entry nahi hai",

  themeTitle: "Theme (Rang)",
  themeDesc: "App, lock screen aur salary slip ka rang chunein",
  languageTitle: "App Language (Bhasha)",
  languageDesc: "Poora app aur Salary Slip is bhasha mein dikhegi",
  dailyReminderTitle: "Daily Attendance Reminder",
  dailyReminderDesc: "Phone calendar mein roz ka reminder (.ics) add karein",
  reminderTimeLabel: "Reminder Time",
  downloadIcsBtn: "Calendar Reminder (.ics) Download Karein",
  pinSecurityTitle: "PIN Security",
  pinSecurityDesc: "PINs salted hash ke roop mein offline save hote hain",
  lockAppBtn: "Lock App",
  changeAppPinBtn: "App PIN Badlein",
  changeAdminPinBtn: "Admin PIN Badlein",
  storageSummaryTitle: "Phone Storage Summary",
  changeLogTitle: "Back-Date Change Log",
  csvExportTitle: "Excel CSV Export (Month-wise)",
  csvExportDesc: "Staff salary, OT, bonus, advance aur kharche ki Excel file",
  jsonBackupTitle: "JSON Backup & Restore",
  jsonBackupDesc: "Saare data, PIN hashes aur settings ka backup save/restore karein",
  clearAllTitle: "Saara Data Clear Karein",
  clearAllBtn: "Clear All",
};

const HINDI: AppStrings = {
  navAttendance: "हाज़िरी",
  navStaff: "स्टाफ",
  navKharcha: "खर्चा",
  navSettings: "सेटिंग्स",
  offlineBadge: "ऑफलाइन",
  localSavedBadge: "लोकल सेव्ड",
  syncedBadge: "सिंक हो गया",
  syncingBadge: "सिंक हो रहा...",
  tabAttendanceTitle: "हिसाब",
  tabAttendanceSubtitle: "स्टाफ हाज़िरी और सैलरी",
  tabStaffTitle: "स्टाफ",
  tabStaffSubtitle: "टीम, एडवांस, ओवरटाइम और स्लिप",
  tabKharchaTitle: "खर्चा",
  tabKharchaSubtitle: "महीने का खर्चा और बजट",
  tabSettingsTitle: "सेटिंग्स",
  tabSettingsSubtitle: "भाषा, रिमाइंडर, पिन और बैकअप",

  reminderBannerPending: (count) =>
    `आज की हाज़िरी बाकी है (${count} स्टाफ बाकी)`,
  reminderBannerAction: "अभी लगाएं",

  subCalendar: "कैलेंडर",
  subHaziri: "आज की हाज़िरी",
  subSummary: "सारांश",
  selectStaff: "स्टाफ चुनें",
  todayAttendanceFor: (name) => `आज की हाज़िरी (${name})`,
  tapToMarkToday: "टैप करके आज का स्टेटस लगाएं",
  markNow: "मार्क करें",
  workingDaysLabel: (name) => `कार्य दिवस (${name})`,
  workingDaysFormula: "उपस्थित + छुट्टी (Holiday) + (आधा दिन × 0.5)",
  payableThisMonth: "इस महीने की देय सैलरी",
  saveBtn: "सेव करें",
  clearBtn: "हटाएं",
  noteOptional: "नोट (वैकल्पिक)",
  noteLabel: "नोट",
  backToToday: "आज पर वापस जाएं",

  haziriTitle: "आज की हाज़िरी",
  haziriSubtitle: (dateText) => `${dateText} • सभी स्टाफ एक साथ मार्क करें`,
  markedLabel: "मार्क",
  pendingLabel: "बाकी",
  haziriTip: "टिप: किसी बटन को दोबारा दबाने पर आज का स्टेटस हट जाएगा।",

  totalPayableSalary: "कुल देय सैलरी",
  daysInMonth: "महीने के दिन",
  summaryFormulaHint: (days) =>
    `देय = (सैलरी ÷ ${days}) × कार्य दिवस + OT + बोनस − एडवांस`,
  earnedCol: "कमाई",
  otBonusCol: "OT+बोनस",
  advanceCol: "एडवांस",
  payableCol: "देय",
  tapRowHint: "किसी भी स्टाफ पर टैप करके उनका कैलेंडर देखें।",

  addStaffBtn: "नया स्टाफ जोड़ें",
  totalStaffLabel: "कुल स्टाफ",
  monthlyPayrollBase: "मासिक सैलरी बेस",
  allStaffCount: (count) => `सभी स्टाफ (${count})`,
  noSalarySet: "सैलरी सेट नहीं",
  perMonth: "माह",
  openStaffPage: "एडवांस / OT / स्लिप",
  viewCalendar: "कैलेंडर",
  backToStaffList: "स्टाफ लिस्ट पर वापस",
  advanceGivenBtn: "एडवांस दिया",
  addOvertimeBtn: "ओवरटाइम जोड़ें",
  addBonusBtn: "बोनस जोड़ें",
  salarySlipBtn: "सैलरी स्लिप (WhatsApp)",
  monthAdvanceTotal: "इस महीने का एडवांस",
  advanceHistoryTitle: "एडवांस / उधार हिस्ट्री",
  overtimeBonusTitle: "ओवरटाइम और बोनस",
  noAdvanceHistory: "अभी कोई एडवांस एंट्री नहीं है।",
  noOtBonusEntries: "इस महीने कोई ओवरटाइम या बोनस नहीं है।",
  otRateLabel: "OT रेट (₹/घंटा)",
  hoursLabel: "घंटे (Hours)",
  ratePerHourLabel: "प्रति घंटा रेट (₹)",
  bonusAmountLabel: "बोनस राशि (₹)",
  salaryTypeLabel: "सैलरी का प्रकार",
  salaryTypeMonthly: "महीना (Monthly)",
  salaryTypeDaily: "रोज़ाना (Per Day)",
  holidayPaidQuestion: "छुट्टी (Holiday) का पैसा मिलेगा?",
  excelBtn: "Excel",
  pdfBtn: "PDF",

  slipHeading: "सैलरी स्लिप",
  slipOwner: "मालिक",
  slipStaff: "स्टाफ",
  slipMonth: "महीना",
  slipPresent: "उपस्थित",
  slipHalfDay: "आधा दिन",
  slipAbsent: "अनुपस्थित",
  slipLeave: "अवकाश (Leave)",
  slipHoliday: "छुट्टियां (Paid)",
  slipWorkingDays: "कार्य दिवस",
  slipMonthlySalary: "मासिक सैलरी",
  slipEarnedSalary: "अर्जित सैलरी",
  slipOvertime: "ओवरटाइम",
  slipBonus: "बोनस",
  slipAdvanceDeducted: "एडवांस कटौती",
  slipFinalPayable: "अंतिम देय राशि",
  sendWhatsAppBtn: "WhatsApp पर भेजें",
  downloadImageBtn: "डाउनलोड",

  addExpenseBtn: "नया खर्चा जोड़ें",
  monthTotalExpense: "इस महीने का कुल खर्चा",
  editBudget: "बजट बदलें",
  setBudget: "बजट सेट करें",
  monthlyBudgetLabel: "महीने का बजट",
  budgetCrossed: "बजट से ज़्यादा खर्चा!",
  remainingBudget: "बचा हुआ बजट",
  categoryWiseExpense: "कैटेगरी के अनुसार खर्चा",
  allExpensesCount: (count) => `सभी खर्चे (${count})`,
  noExpensesYet: "अभी कोई खर्चा दर्ज नहीं है",

  themeTitle: "थीम (Theme)",
  themeDesc: "ऐप, लॉक स्क्रीन और सैलरी स्लिप का रंग चुनें",
  languageTitle: "ऐप की भाषा (Language)",
  languageDesc: "पूरा ऐप और सैलरी स्लिप चुनी गई भाषा में दिखेगी",
  dailyReminderTitle: "दैनिक हाज़िरी रिमाइंडर",
  dailyReminderDesc: "फ़ोन कैलेंडर में रोज़ का रिमाइंडर (.ics) जोड़ें",
  reminderTimeLabel: "रिमाइंडर समय",
  downloadIcsBtn: "कैलेंडर रिमाइंडर (.ics) डाउनलोड करें",
  pinSecurityTitle: "पिन सुरक्षा (PIN)",
  pinSecurityDesc: "सभी पिन सुरक्षित हैश के रूप में ऑफलाइन सेव रहते हैं",
  lockAppBtn: "ऐप लॉक करें",
  changeAppPinBtn: "ऐप पिन बदलें",
  changeAdminPinBtn: "एडमिन पिन बदलें",
  storageSummaryTitle: "फ़ोन स्टोरेज सारांश",
  changeLogTitle: "बैक-डेट बदलाव लॉग",
  csvExportTitle: "Excel CSV एक्सपोर्ट (माहवार)",
  csvExportDesc: "स्टाफ सैलरी, OT, बोनस, एडवांस और खर्चे की Excel फ़ाइल",
  jsonBackupTitle: "JSON बैकअप और रीस्टोर",
  jsonBackupDesc: "सारा डेटा, पिन हैश और सेटिंग्स का बैकअप सेव/रीस्टोर करें",
  clearAllTitle: "सारा डेटा साफ़ करें",
  clearAllBtn: "सब डिलीट करें",
};

export function getStrings(language: AppLanguage): AppStrings {
  return language === "hindi" ? HINDI : HINGLISH;
}

export function getStatusLabel(
  status: AttendanceStatus,
  language: AppLanguage
): string {
  if (language === "hindi") {
    const map: Record<AttendanceStatus, string> = {
      present: "उपस्थित",
      half_day: "आधा दिन",
      absent: "अनुपस्थित",
      leave: "अवकाश",
      holiday: "छुट्टी",
    };
    return map[status];
  }
  const map: Record<AttendanceStatus, string> = {
    present: "Present",
    half_day: "Half Day",
    absent: "Absent",
    leave: "Leave",
    holiday: "Holiday",
  };
  return map[status];
}

export function getExpenseCategoryLabel(
  category: ExpenseCategory,
  language: AppLanguage
): string {
  if (language === "hindi") {
    const map: Record<ExpenseCategory, string> = {
      Khana: "खाना",
      Petrol: "पेट्रोल",
      Ghar: "घर",
      Bills: "बिल",
      Shopping: "शॉपिंग",
      Medical: "मेडिकल",
      Other: "अन्य",
    };
    return map[category];
  }
  return category;
}
