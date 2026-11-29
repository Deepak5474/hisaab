import { AppLanguage, AppTheme, AttendanceStatus } from "@/types/hisaab";

export interface ThemeMeta {
  id: AppTheme;
  nameHinglish: string;
  nameHindi: string;
  descHinglish: string;
  descHindi: string;
  previewBg: string;
  previewCard: string;
  previewAccent: string;
  previewText: string;
  themeColor: string;
  isLight: boolean;
}

export const APP_THEMES: ThemeMeta[] = [
  {
    id: "dark_green",
    nameHinglish: "Dark Green",
    nameHindi: "डार्क ग्रीन",
    descHinglish: "Default dark aur emerald look",
    descHindi: "डिफ़ॉल्ट डार्क और हरा रंग",
    previewBg: "#020617",
    previewCard: "#0f172a",
    previewAccent: "#10b981",
    previewText: "#f8fafc",
    themeColor: "#020617",
    isLight: false,
  },
  {
    id: "light",
    nameHinglish: "Light",
    nameHindi: "लाइट (सफ़ेद)",
    descHinglish: "Safed background, dhoop mein aasaan",
    descHindi: "सफ़ेद बैकग्राउंड, धूप में साफ़ दिखे",
    previewBg: "#f1f5f9",
    previewCard: "#ffffff",
    previewAccent: "#059669",
    previewText: "#0f172a",
    themeColor: "#f8fafc",
    isLight: true,
  },
  {
    id: "royal_blue",
    nameHinglish: "Royal Blue",
    nameHindi: "रॉयल ब्लू",
    descHinglish: "Deep navy aur bright blue",
    descHindi: "गहरा नेवी और चमकदार नीला",
    previewBg: "#060d24",
    previewCard: "#0d1a3d",
    previewAccent: "#3b82f6",
    previewText: "#f8fafc",
    themeColor: "#060d24",
    isLight: false,
  },
  {
    id: "kesariya",
    nameHinglish: "Kesariya",
    nameHindi: "केसरिया",
    descHinglish: "Warm dark aur kesariya accent",
    descHindi: "गर्म डार्क और केसरिया रंग",
    previewBg: "#140b05",
    previewCard: "#211309",
    previewAccent: "#f97316",
    previewText: "#fff7ed",
    themeColor: "#140b05",
    isLight: false,
  },
  {
    id: "ios_glass",
    nameHinglish: "iOS Glass",
    nameHindi: "iOS ग्लास",
    descHinglish: "Frosted glass & colourful gradient",
    descHindi: "फ्रॉस्टेड ग्लास और रंगीन ग्रेडिएंट",
    previewBg: "linear-gradient(135deg, #1d4ed8 0%, #7c3aed 50%, #db2777 100%)",
    previewCard: "rgba(255, 255, 255, 0.22)",
    previewAccent: "#38bdf8",
    previewText: "#ffffff",
    themeColor: "#1e1b4b",
    isLight: false,
  },
];

export const THEME_MAP: Record<AppTheme, ThemeMeta> = APP_THEMES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<AppTheme, ThemeMeta>
);

export function getThemeLabel(theme: ThemeMeta, language: AppLanguage): string {
  return language === "hindi" ? theme.nameHindi : theme.nameHinglish;
}

export function getThemeDesc(theme: ThemeMeta, language: AppLanguage): string {
  return language === "hindi" ? theme.descHindi : theme.descHinglish;
}

export interface StatusThemeClasses {
  cellBg: string;
  cellBorder: string;
  cellText: string;
  badgeBg: string;
  dotBg: string;
}

const DARK_STATUS_CLASSES: Record<AttendanceStatus, StatusThemeClasses> = {
  present: {
    cellBg: "bg-emerald-500/20",
    cellBorder: "border-emerald-500/60",
    cellText: "text-emerald-300",
    badgeBg: "bg-emerald-500 text-slate-950",
    dotBg: "bg-emerald-400",
  },
  half_day: {
    cellBg: "bg-amber-500/20",
    cellBorder: "border-amber-500/60",
    cellText: "text-amber-300",
    badgeBg: "bg-amber-400 text-slate-950",
    dotBg: "bg-amber-400",
  },
  absent: {
    cellBg: "bg-rose-500/20",
    cellBorder: "border-rose-500/60",
    cellText: "text-rose-300",
    badgeBg: "bg-rose-500 text-white",
    dotBg: "bg-rose-400",
  },
  leave: {
    cellBg: "bg-sky-500/20",
    cellBorder: "border-sky-500/60",
    cellText: "text-sky-300",
    badgeBg: "bg-sky-400 text-slate-950",
    dotBg: "bg-sky-400",
  },
  holiday: {
    cellBg: "bg-purple-500/20",
    cellBorder: "border-purple-500/60",
    cellText: "text-purple-300",
    badgeBg: "bg-purple-400 text-slate-950",
    dotBg: "bg-purple-400",
  },
};

const LIGHT_STATUS_CLASSES: Record<AttendanceStatus, StatusThemeClasses> = {
  present: {
    cellBg: "bg-emerald-100",
    cellBorder: "border-emerald-500",
    cellText: "text-emerald-900",
    badgeBg: "bg-emerald-600 text-white",
    dotBg: "bg-emerald-600",
  },
  half_day: {
    cellBg: "bg-amber-100",
    cellBorder: "border-amber-500",
    cellText: "text-amber-900",
    badgeBg: "bg-amber-500 text-slate-950",
    dotBg: "bg-amber-500",
  },
  absent: {
    cellBg: "bg-rose-100",
    cellBorder: "border-rose-500",
    cellText: "text-rose-900",
    badgeBg: "bg-rose-600 text-white",
    dotBg: "bg-rose-600",
  },
  leave: {
    cellBg: "bg-sky-100",
    cellBorder: "border-sky-500",
    cellText: "text-sky-900",
    badgeBg: "bg-sky-600 text-white",
    dotBg: "bg-sky-600",
  },
  holiday: {
    cellBg: "bg-purple-100",
    cellBorder: "border-purple-500",
    cellText: "text-purple-900",
    badgeBg: "bg-purple-600 text-white",
    dotBg: "bg-purple-600",
  },
};

const GLASS_STATUS_CLASSES: Record<AttendanceStatus, StatusThemeClasses> = {
  present: {
    cellBg: "bg-emerald-500/30",
    cellBorder: "border-emerald-300/75",
    cellText: "text-emerald-100",
    badgeBg: "bg-emerald-400 text-slate-950",
    dotBg: "bg-emerald-300",
  },
  half_day: {
    cellBg: "bg-amber-500/30",
    cellBorder: "border-amber-300/75",
    cellText: "text-amber-100",
    badgeBg: "bg-amber-300 text-slate-950",
    dotBg: "bg-amber-300",
  },
  absent: {
    cellBg: "bg-rose-500/35",
    cellBorder: "border-rose-300/75",
    cellText: "text-rose-100",
    badgeBg: "bg-rose-500 text-white",
    dotBg: "bg-rose-300",
  },
  leave: {
    cellBg: "bg-sky-500/30",
    cellBorder: "border-sky-300/75",
    cellText: "text-sky-100",
    badgeBg: "bg-sky-300 text-slate-950",
    dotBg: "bg-sky-300",
  },
  holiday: {
    cellBg: "bg-purple-500/35",
    cellBorder: "border-purple-300/75",
    cellText: "text-purple-100",
    badgeBg: "bg-purple-300 text-slate-950",
    dotBg: "bg-purple-300",
  },
};

export function getStatusThemeClasses(
  status: AttendanceStatus,
  theme: AppTheme
): StatusThemeClasses {
  if (theme === "light") return LIGHT_STATUS_CLASSES[status];
  if (theme === "ios_glass") return GLASS_STATUS_CLASSES[status];
  return DARK_STATUS_CLASSES[status];
}
