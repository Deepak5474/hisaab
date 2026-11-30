"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BellRing,
  CalendarDays,
  Cloud,
  IndianRupee,
  Menu,
  MessageCircle,
  RefreshCw,
  Users,
  WifiOff,
} from "lucide-react";
import { ATTENDANCE_STATUS_MAP } from "@/lib/constants";
import { getTodayKey } from "@/lib/format";
import { getStrings } from "@/lib/i18n";
import {
  clearHisaabData,
  DEFAULT_MAIN_STAFF_ID,
  EMPTY_HISAAB_DATA,
  loadHisaabData,
  saveHisaabData,
} from "@/lib/storage";
import { usePwaInstall } from "@/lib/pwaInstall";
import {
  buildRenewWhatsAppUrl,
  clearCachedAuthUser,
  clearCachedSubscription,
  computePlanSummary,
  fetchOwnSubscription,
  loadCachedAuthUser,
  loadCachedSubscription,
  saveCachedAuthUser,
} from "@/lib/subscription";
import {
  getSupabaseClient,
  pushCloudAppData,
  syncWithSupabase,
} from "@/lib/supabase";
import { THEME_MAP } from "@/lib/themes";
import {
  AdminProfile,
  AppLanguage,
  AppTab,
  AppTheme,
  AttendanceChangeLogEntry,
  AttendanceStatus,
  ExpenseCategory,
  HisaabData,
  SalaryType,
  SecurityConfig,
  SubscriptionRecord,
  SyncStatus,
} from "@/types/hisaab";
import { AdminPinModal } from "./AdminPinModal";
import { AttendanceSubView, AttendanceTab } from "./AttendanceTab";
import { AuthLoginScreen } from "./AuthLoginScreen";
import type { CloudUserInfo } from "./CloudSyncCard";
import { KharchaTab } from "./KharchaTab";
import { LaunchSplash } from "./LaunchSplash";
import { PinLockScreen } from "./PinLockScreen";
import { PinSetupScreen } from "./PinSetupScreen";
import { PwaInstallBanner } from "./PwaInstallBanner";
import { SideMenuDrawer } from "./SideMenuDrawer";
import { StaffTab } from "./StaffTab";
import { SubscriptionExpiredScreen } from "./SubscriptionExpiredScreen";

const BACKGROUND_LOCK_MS = 2 * 60 * 1000; // 2 minutes
const ADMIN_UNLOCK_MS = 2 * 60 * 1000; // 2 minutes

function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function applyThemeToDocument(theme: AppTheme): void {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-theme", theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", THEME_MAP[theme].themeColor);
  }
}

export function HisaabApp() {
  const [activeTab, setActiveTab] = useState<AppTab>("attendance");
  const [attendanceSubView, setAttendanceSubView] =
    useState<AttendanceSubView>("calendar");
  const [selectedStaffId, setSelectedStaffId] = useState<string>(
    DEFAULT_MAIN_STAFF_ID
  );
  const [data, setData] = useState<HisaabData>(EMPTY_HISAAB_DATA);
  const [hydrated, setHydrated] = useState(false);
  const [splashDone, setSplashDone] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const pwaInstall = usePwaInstall();

  useEffect(() => {
    const timer = window.setTimeout(() => setSplashDone(true), 450);
    return () => window.clearTimeout(timer);
  }, []);

  const [cloudUser, setCloudUser] = useState<CloudUserInfo | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [subscriptionRecord, setSubscriptionRecord] =
    useState<SubscriptionRecord | null>(null);
  const [subscriptionFromCache, setSubscriptionFromCache] = useState(false);
  const [subscriptionChecked, setSubscriptionChecked] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("offline");
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);

  const latestDataRef = useRef<HisaabData>(EMPTY_HISAAB_DATA);
  const cloudUserRef = useRef<CloudUserInfo | null>(null);
  const pushTimerRef = useRef<number | null>(null);
  const hasPendingPushRef = useRef(false);

  const [isSideMenuOpen, setIsSideMenuOpen] = useState(false);
  const [isAppLocked, setIsAppLocked] = useState(true);
  const [adminUnlockedUntil, setAdminUnlockedUntil] = useState<number | null>(
    null
  );
  const [adminSecondsLeft, setAdminSecondsLeft] = useState(0);
  const [pendingAdminAction, setPendingAdminAction] = useState<{
    reason: string;
    action: () => void;
  } | null>(null);

  const backgroundTimestampRef = useRef<number | null>(null);

  useEffect(() => {
    const loaded = loadHisaabData();
    setData(loaded);
    applyThemeToDocument(loaded.theme);
    setSelectedStaffId((prev) =>
      loaded.staff.some((s) => s.id === prev)
        ? prev
        : loaded.staff[0]?.id ?? DEFAULT_MAIN_STAFF_ID
    );
    setIsAppLocked(Boolean(loaded.security));
    setHydrated(true);

    const updateOnlineStatus = () => {
      setIsOffline(!navigator.onLine);
    };
    updateOnlineStatus();
    window.addEventListener("online", updateOnlineStatus);
    window.addEventListener("offline", updateOnlineStatus);
    return () => {
      window.removeEventListener("online", updateOnlineStatus);
      window.removeEventListener("offline", updateOnlineStatus);
    };
  }, []);

  useEffect(() => {
    if (hydrated) {
      applyThemeToDocument(data.theme);
    }
  }, [data.theme, hydrated]);

  useEffect(() => {
    if (!data.security) return;

    const markBackgrounded = () => {
      if (backgroundTimestampRef.current === null) {
        backgroundTimestampRef.current = Date.now();
      }
    };

    const checkForegroundReturn = () => {
      const hiddenAt = backgroundTimestampRef.current;
      backgroundTimestampRef.current = null;
      if (hiddenAt !== null && Date.now() - hiddenAt >= BACKGROUND_LOCK_MS) {
        setIsAppLocked(true);
        setIsSideMenuOpen(false);
        setAdminUnlockedUntil(null);
        setPendingAdminAction(null);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        markBackgrounded();
      } else {
        checkForegroundReturn();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", markBackgrounded);
    window.addEventListener("pageshow", checkForegroundReturn);
    window.addEventListener("focus", checkForegroundReturn);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", markBackgrounded);
      window.removeEventListener("pageshow", checkForegroundReturn);
      window.removeEventListener("focus", checkForegroundReturn);
    };
  }, [data.security]);

  useEffect(() => {
    if (!adminUnlockedUntil) {
      setAdminSecondsLeft(0);
      return;
    }

    const tick = () => {
      const remaining = adminUnlockedUntil - Date.now();
      if (remaining <= 0) {
        setAdminUnlockedUntil(null);
        setAdminSecondsLeft(0);
      } else {
        setAdminSecondsLeft(Math.ceil(remaining / 1000));
      }
    };

    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [adminUnlockedUntil]);

  const isAdminUnlocked =
    adminUnlockedUntil !== null && Date.now() < adminUnlockedUntil;

  useEffect(() => {
    latestDataRef.current = data;
  }, [data]);

  useEffect(() => {
    cloudUserRef.current = cloudUser;
  }, [cloudUser]);

  const flushCloudPush = useCallback(
    async (userOverride?: CloudUserInfo | null) => {
      const user = userOverride ?? cloudUserRef.current;
      const client = getSupabaseClient();
      if (!client || !user) return;
      if (pushTimerRef.current !== null) {
        window.clearTimeout(pushTimerRef.current);
        pushTimerRef.current = null;
      }
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setSyncStatus("offline");
        return;
      }
      hasPendingPushRef.current = false;
      setSyncStatus("syncing");
      const ok = await pushCloudAppData(client, user.id, latestDataRef.current);
      setSyncStatus(ok ? "synced" : "offline");
      if (!ok) {
        hasPendingPushRef.current = true;
      }
    },
    []
  );

  const scheduleCloudPush = useCallback(() => {
    const user = cloudUserRef.current;
    const client = getSupabaseClient();
    if (!client || !user) return;
    hasPendingPushRef.current = true;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setSyncStatus("offline");
      return;
    }
    setSyncStatus("syncing");
    if (pushTimerRef.current !== null) {
      window.clearTimeout(pushTimerRef.current);
    }
    pushTimerRef.current = window.setTimeout(() => {
      pushTimerRef.current = null;
      void flushCloudPush();
    }, 1200);
  }, [flushCloudPush]);

  const refreshSubscription = useCallback(
    async (userOverride?: CloudUserInfo | null) => {
      const user = userOverride ?? cloudUserRef.current;
      if (!user) {
        setSubscriptionRecord(null);
        setSubscriptionFromCache(false);
        setSubscriptionChecked(true);
        return;
      }

      const cached = loadCachedSubscription(user.id);
      if (cached) {
        setSubscriptionRecord(cached);
        setSubscriptionFromCache(true);
      }

      const client = getSupabaseClient();
      if (!client || (typeof navigator !== "undefined" && !navigator.onLine)) {
        setSubscriptionChecked(true);
        return;
      }

      const res = await fetchOwnSubscription(client, user.id);
      if (res.record) {
        setSubscriptionRecord(res.record);
        setSubscriptionFromCache(false);
      } else if (!cached && !res.offline) {
        // Fallback if trigger row is not present yet
        setSubscriptionRecord(null);
        setSubscriptionFromCache(false);
      }
      setSubscriptionChecked(true);
    },
    []
  );

  const runCloudSync = useCallback(
    async (userOverride?: CloudUserInfo | null) => {
      const user = userOverride ?? cloudUserRef.current;
      const client = getSupabaseClient();
      if (!client || !user) {
        setSyncStatus("offline");
        return;
      }
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setSyncStatus("offline");
        return;
      }
      if (pushTimerRef.current !== null) {
        window.clearTimeout(pushTimerRef.current);
        pushTimerRef.current = null;
      }
      hasPendingPushRef.current = false;
      setSyncStatus("syncing");
      const result = await syncWithSupabase(
        client,
        user.id,
        latestDataRef.current
      );
      if (result.source === "pulled") {
        latestDataRef.current = result.data;
        saveHisaabData(result.data);
        setData(result.data);
        applyThemeToDocument(result.data.theme);
        setSelectedStaffId((prev) =>
          result.data.staff.some((s) => s.id === prev)
            ? prev
            : result.data.staff[0]?.id ?? DEFAULT_MAIN_STAFF_ID
        );
        setIsAppLocked(Boolean(result.data.security));
      }
      setSyncStatus(result.status);
    },
    []
  );

  const handleLoggedOut = useCallback(() => {
    if (pushTimerRef.current !== null) {
      window.clearTimeout(pushTimerRef.current);
      pushTimerRef.current = null;
    }
    hasPendingPushRef.current = false;
    clearCachedAuthUser();
    clearCachedSubscription();
    setCloudUser(null);
    cloudUserRef.current = null;
    setSubscriptionRecord(null);
    setSubscriptionFromCache(false);
    setSubscriptionChecked(false);
    setSyncStatus("offline");
    setIsSideMenuOpen(false);
    setAdminUnlockedUntil(null);
    setPendingAdminAction(null);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const client = getSupabaseClient();
    if (!client) {
      setSyncStatus("offline");
      setAuthChecked(true);
      setSubscriptionChecked(true);
      return;
    }

    let cancelled = false;

    const activateUser = async (userInfo: CloudUserInfo, onlineSync: boolean) => {
      setCloudUser(userInfo);
      cloudUserRef.current = userInfo;
      saveCachedAuthUser({ id: userInfo.id, email: userInfo.email ?? null });

      const cachedSub = loadCachedSubscription(userInfo.id);
      if (cachedSub) {
        setSubscriptionRecord(cachedSub);
        setSubscriptionFromCache(true);
        setSubscriptionChecked(true);
      }

      if (onlineSync) {
        await Promise.all([refreshSubscription(userInfo), runCloudSync(userInfo)]);
      } else {
        setSubscriptionChecked(true);
        setSyncStatus("offline");
      }
    };

    const initAuth = async () => {
      const { data: sessionRes } = await client.auth.getSession();
      if (cancelled) return;
      const sessionUser = sessionRes.session?.user ?? null;

      if (sessionUser) {
        await activateUser(
          { id: sessionUser.id, email: sessionUser.email ?? null },
          typeof navigator === "undefined" ? true : navigator.onLine
        );
      } else if (typeof navigator !== "undefined" && !navigator.onLine) {
        const cachedUser = loadCachedAuthUser();
        if (cachedUser) {
          await activateUser(cachedUser, false);
        } else {
          setSubscriptionChecked(true);
          setSyncStatus("offline");
        }
      } else {
        clearCachedAuthUser();
        clearCachedSubscription();
        setCloudUser(null);
        cloudUserRef.current = null;
        setSubscriptionRecord(null);
        setSubscriptionChecked(true);
        setSyncStatus("offline");
      }

      if (!cancelled) {
        setAuthChecked(true);
      }
    };

    void initAuth();

    const { data: authListener } = client.auth.onAuthStateChange(
      (event, session) => {
        const nextSessionUser = session?.user ?? null;
        if (event === "PASSWORD_RECOVERY") {
          setIsPasswordRecovery(true);
          setIsSideMenuOpen(true);
        }

        if (nextSessionUser) {
          const info: CloudUserInfo = {
            id: nextSessionUser.id,
            email: nextSessionUser.email ?? null,
          };
          setCloudUser(info);
          cloudUserRef.current = info;
          saveCachedAuthUser({ id: info.id, email: info.email ?? null });
          setAuthChecked(true);
          void refreshSubscription(info);
          void runCloudSync(info);
        } else if (event === "SIGNED_OUT") {
          handleLoggedOut();
          setAuthChecked(true);
        }
      }
    );

    const handleOnline = () => {
      const user = cloudUserRef.current;
      if (!user) return;
      void refreshSubscription(user);
      if (hasPendingPushRef.current) {
        void flushCloudPush(user);
      } else {
        void runCloudSync(user);
      }
    };

    const handleVisibilityOrHide = () => {
      const user = cloudUserRef.current;
      if (!user) return;
      if (document.hidden) {
        if (hasPendingPushRef.current) {
          void flushCloudPush(user);
        }
      } else if (typeof navigator === "undefined" || navigator.onLine) {
        void refreshSubscription(user);
      }
    };

    window.addEventListener("online", handleOnline);
    document.addEventListener("visibilitychange", handleVisibilityOrHide);
    window.addEventListener("pagehide", handleVisibilityOrHide);

    return () => {
      cancelled = true;
      authListener.subscription.unsubscribe();
      window.removeEventListener("online", handleOnline);
      document.removeEventListener("visibilitychange", handleVisibilityOrHide);
      window.removeEventListener("pagehide", handleVisibilityOrHide);
      if (pushTimerRef.current !== null) {
        window.clearTimeout(pushTimerRef.current);
        pushTimerRef.current = null;
      }
    };
  }, [hydrated, flushCloudPush, refreshSubscription, runCloudSync, handleLoggedOut]);

  const updateData = (updater: (prev: HisaabData) => HisaabData) => {
    setData((prev) => {
      const updated = updater(prev);
      const next: HisaabData = {
        ...updated,
        updatedAt: new Date().toISOString(),
      };
      latestDataRef.current = next;
      saveHisaabData(next);
      return next;
    });
    scheduleCloudPush();
  };

  const handleRequireAdmin = (reason: string, action: () => void) => {
    if (!data.security || isAdminUnlocked) {
      action();
      return;
    }
    setPendingAdminAction({ reason, action });
  };

  const handleAdminUnlockSuccess = () => {
    const until = Date.now() + ADMIN_UNLOCK_MS;
    setAdminUnlockedUntil(until);
    setAdminSecondsLeft(Math.ceil(ADMIN_UNLOCK_MS / 1000));
    const pending = pendingAdminAction;
    setPendingAdminAction(null);
    if (pending) {
      pending.action();
    }
  };

  const handleSaveAttendance = (
    staffId: string,
    dateKey: string,
    status: AttendanceStatus,
    note: string
  ) => {
    const trimmedNote = note.trim();
    const todayKey = getTodayKey();

    updateData((prev) => {
      const prevRecord = prev.staffAttendance[staffId]?.[dateKey];
      const staffMember = prev.staff.find((s) => s.id === staffId);
      const oldStatusLabel = prevRecord
        ? ATTENDANCE_STATUS_MAP[prevRecord.status].label
        : "Not Marked";
      const newStatusLabel = ATTENDANCE_STATUS_MAP[status].label;

      let nextChangeLog = prev.changeLog;
      if (dateKey < todayKey) {
        const entry: AttendanceChangeLogEntry = {
          id: generateId("log"),
          dateEdited: dateKey,
          staffId,
          staffName: staffMember?.name ?? "Staff",
          oldStatus: oldStatusLabel,
          newStatus: newStatusLabel,
          changedAt: new Date().toISOString(),
        };
        nextChangeLog = [entry, ...prev.changeLog].slice(0, 200);
      }

      return {
        ...prev,
        staffAttendance: {
          ...prev.staffAttendance,
          [staffId]: {
            ...(prev.staffAttendance[staffId] ?? {}),
            [dateKey]: {
              date: dateKey,
              status,
              note: trimmedNote || undefined,
              updatedAt: new Date().toISOString(),
            },
          },
        },
        changeLog: nextChangeLog,
      };
    });
  };

  const handleDeleteAttendance = (staffId: string, dateKey: string) => {
    const todayKey = getTodayKey();

    updateData((prev) => {
      const prevRecord = prev.staffAttendance[staffId]?.[dateKey];
      const staffMember = prev.staff.find((s) => s.id === staffId);
      const currentStaffMap = { ...(prev.staffAttendance[staffId] ?? {}) };
      delete currentStaffMap[dateKey];

      let nextChangeLog = prev.changeLog;
      if (dateKey < todayKey && prevRecord) {
        const entry: AttendanceChangeLogEntry = {
          id: generateId("log"),
          dateEdited: dateKey,
          staffId,
          staffName: staffMember?.name ?? "Staff",
          oldStatus: ATTENDANCE_STATUS_MAP[prevRecord.status].label,
          newStatus: "Cleared",
          changedAt: new Date().toISOString(),
        };
        nextChangeLog = [entry, ...prev.changeLog].slice(0, 200);
      }

      return {
        ...prev,
        staffAttendance: {
          ...prev.staffAttendance,
          [staffId]: currentStaffMap,
        },
        changeLog: nextChangeLog,
      };
    });
  };

  const handleAddStaff = (payload: {
    name: string;
    mobile?: string;
    salaryType: SalaryType;
    monthlySalary: number | null;
    dailyRate: number | null;
    holidayPaid: boolean;
    overtimeRate: number | null;
  }) => {
    const now = new Date().toISOString();
    const id = generateId("staff");
    updateData((prev) => ({
      ...prev,
      staff: [
        ...prev.staff,
        {
          id,
          name: payload.name,
          mobile: payload.mobile,
          salaryType: payload.salaryType,
          monthlySalary: payload.monthlySalary,
          dailyRate: payload.dailyRate,
          holidayPaid: payload.holidayPaid,
          overtimeRate: payload.overtimeRate,
          createdAt: now,
          updatedAt: now,
        },
      ],
      staffAttendance: {
        ...prev.staffAttendance,
        [id]: {},
      },
    }));
    setSelectedStaffId(id);
  };

  const handleUpdateStaff = (
    id: string,
    payload: {
      name: string;
      mobile?: string;
      salaryType: SalaryType;
      monthlySalary: number | null;
      dailyRate: number | null;
      holidayPaid: boolean;
      overtimeRate: number | null;
    }
  ) => {
    updateData((prev) => ({
      ...prev,
      staff: prev.staff.map((member) =>
        member.id === id
          ? {
              ...member,
              name: payload.name,
              mobile: payload.mobile,
              salaryType: payload.salaryType,
              monthlySalary: payload.monthlySalary,
              dailyRate: payload.dailyRate,
              holidayPaid: payload.holidayPaid,
              overtimeRate: payload.overtimeRate,
              updatedAt: new Date().toISOString(),
            }
          : member
      ),
    }));
  };

  const handleDeleteStaff = (id: string) => {
    updateData((prev) => {
      if (prev.staff.length <= 1) return prev;
      const nextStaff = prev.staff.filter((member) => member.id !== id);
      const nextAttendance = { ...prev.staffAttendance };
      delete nextAttendance[id];

      if (selectedStaffId === id) {
        setSelectedStaffId(nextStaff[0]?.id ?? DEFAULT_MAIN_STAFF_ID);
      }

      return {
        ...prev,
        staff: nextStaff,
        staffAttendance: nextAttendance,
        advances: prev.advances.filter((a) => a.staffId !== id),
        overtimeEntries: prev.overtimeEntries.filter((o) => o.staffId !== id),
        bonusEntries: prev.bonusEntries.filter((b) => b.staffId !== id),
      };
    });
  };

  const handleAddAdvance = (payload: {
    staffId: string;
    amount: number;
    date: string;
    note?: string;
  }) => {
    const now = new Date().toISOString();
    updateData((prev) => ({
      ...prev,
      advances: [
        {
          id: generateId("adv"),
          staffId: payload.staffId,
          amount: payload.amount,
          date: payload.date,
          note: payload.note,
          createdAt: now,
          updatedAt: now,
        },
        ...prev.advances,
      ],
    }));
  };

  const handleDeleteAdvance = (id: string) => {
    updateData((prev) => ({
      ...prev,
      advances: prev.advances.filter((a) => a.id !== id),
    }));
  };

  const handleAddOvertime = (payload: {
    staffId: string;
    hours: number;
    ratePerHour: number;
    date: string;
    note?: string;
  }) => {
    const now = new Date().toISOString();
    const amount = Math.round(payload.hours * payload.ratePerHour * 100) / 100;
    updateData((prev) => ({
      ...prev,
      staff: prev.staff.map((m) =>
        m.id === payload.staffId
          ? { ...m, overtimeRate: payload.ratePerHour, updatedAt: now }
          : m
      ),
      overtimeEntries: [
        {
          id: generateId("ot"),
          staffId: payload.staffId,
          hours: payload.hours,
          ratePerHour: payload.ratePerHour,
          amount,
          date: payload.date,
          note: payload.note,
          createdAt: now,
          updatedAt: now,
        },
        ...prev.overtimeEntries,
      ],
    }));
  };

  const handleDeleteOvertime = (id: string) => {
    updateData((prev) => ({
      ...prev,
      overtimeEntries: prev.overtimeEntries.filter((o) => o.id !== id),
    }));
  };

  const handleAddBonus = (payload: {
    staffId: string;
    amount: number;
    date: string;
    note?: string;
  }) => {
    const now = new Date().toISOString();
    updateData((prev) => ({
      ...prev,
      bonusEntries: [
        {
          id: generateId("bon"),
          staffId: payload.staffId,
          amount: payload.amount,
          date: payload.date,
          note: payload.note,
          createdAt: now,
          updatedAt: now,
        },
        ...prev.bonusEntries,
      ],
    }));
  };

  const handleDeleteBonus = (id: string) => {
    updateData((prev) => ({
      ...prev,
      bonusEntries: prev.bonusEntries.filter((b) => b.id !== id),
    }));
  };

  const handleAddExpense = (payload: {
    amount: number;
    category: ExpenseCategory;
    date: string;
    note?: string;
  }) => {
    const now = new Date().toISOString();
    updateData((prev) => ({
      ...prev,
      expenses: [
        {
          id: generateId("exp"),
          amount: payload.amount,
          category: payload.category,
          date: payload.date,
          note: payload.note,
          createdAt: now,
          updatedAt: now,
        },
        ...prev.expenses,
      ],
    }));
  };

  const handleUpdateExpense = (
    id: string,
    payload: {
      amount: number;
      category: ExpenseCategory;
      date: string;
      note?: string;
    }
  ) => {
    updateData((prev) => ({
      ...prev,
      expenses: prev.expenses.map((item) =>
        item.id === id
          ? {
              ...item,
              ...payload,
              updatedAt: new Date().toISOString(),
            }
          : item
      ),
    }));
  };

  const handleDeleteExpense = (id: string) => {
    updateData((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((item) => item.id !== id),
    }));
  };

  const handleSetBudget = (budget: number | null) => {
    updateData((prev) => ({
      ...prev,
      monthlyBudget: budget,
    }));
  };

  const handleImportData = (nextData: HisaabData) => {
    const stamped: HisaabData = {
      ...nextData,
      updatedAt: new Date().toISOString(),
    };
    latestDataRef.current = stamped;
    saveHisaabData(stamped);
    setData(stamped);
    applyThemeToDocument(stamped.theme);
    setSelectedStaffId(stamped.staff[0]?.id ?? DEFAULT_MAIN_STAFF_ID);
    scheduleCloudPush();
  };

  const handleClearAll = () => {
    clearHisaabData();
    const fresh: HisaabData = {
      ...EMPTY_HISAAB_DATA,
      updatedAt: new Date().toISOString(),
    };
    latestDataRef.current = fresh;
    saveHisaabData(fresh);
    setData(fresh);
    applyThemeToDocument(fresh.theme);
    setSelectedStaffId(fresh.staff[0]?.id ?? DEFAULT_MAIN_STAFF_ID);
    setAdminUnlockedUntil(null);
    setIsSideMenuOpen(false);
    setIsAppLocked(false);
    scheduleCloudPush();
  };

  const handleUpdateSecurity = (nextSecurity: SecurityConfig) => {
    updateData((prev) => ({
      ...prev,
      security: nextSecurity,
      profile: {
        ...prev.profile,
        ownerName: nextSecurity.ownerName,
      },
    }));
  };

  const handleUpdateProfile = (nextProfile: AdminProfile) => {
    updateData((prev) => ({
      ...prev,
      profile: nextProfile,
      security: prev.security
        ? {
            ...prev.security,
            ownerName: nextProfile.ownerName,
            updatedAt: nextProfile.updatedAt,
          }
        : null,
    }));
  };

  const handleSetLanguage = (language: AppLanguage) => {
    updateData((prev) => ({
      ...prev,
      language,
    }));
  };

  const handleSetReminderTime = (reminderTime: string) => {
    updateData((prev) => ({
      ...prev,
      reminderTime,
    }));
  };

  const handleSetTheme = (theme: AppTheme) => {
    applyThemeToDocument(theme);
    updateData((prev) => ({
      ...prev,
      theme,
    }));
  };

  const todayKey = getTodayKey();
  const unmarkedTodayCount = useMemo(() => {
    return data.staff.filter(
      (member) => !data.staffAttendance[member.id]?.[todayKey]
    ).length;
  }, [data.staff, data.staffAttendance, todayKey]);

  const t = getStrings(data.language);
  const planSummary = useMemo(
    () =>
      computePlanSummary(
        subscriptionRecord,
        cloudUser?.email ?? null,
        subscriptionFromCache
      ),
    [subscriptionRecord, cloudUser?.email, subscriptionFromCache]
  );

  const hasExistingLocalData =
    data.expenses.length > 0 ||
    data.staff.length > 1 ||
    data.advances.length > 0 ||
    data.overtimeEntries.length > 0 ||
    data.bonusEntries.length > 0 ||
    Object.values(data.staffAttendance).some(
      (m) => Object.keys(m).length > 0
    );

  if (
    !hydrated ||
    !authChecked ||
    (cloudUser && !subscriptionChecked) ||
    !splashDone
  ) {
    return <LaunchSplash />;
  }

  if (!cloudUser) {
    return (
      <>
        {pwaInstall.showOneTimeBanner && (
          <div className="mx-auto max-w-md px-4 pt-4">
            <PwaInstallBanner
              language={data.language}
              onInstall={pwaInstall.promptInstall}
              onDismiss={pwaInstall.dismissOneTimeBanner}
            />
          </div>
        )}
        <AuthLoginScreen
          hasExistingData={hasExistingLocalData}
          language={data.language}
          onSetLanguage={(language) => {
            setData((prev) => {
              const next = { ...prev, language };
              latestDataRef.current = next;
              saveHisaabData(next);
              return next;
            });
          }}
        />
      </>
    );
  }

  if (data.security && isAppLocked) {
    return (
      <PinLockScreen
        security={data.security}
        onUnlock={() => setIsAppLocked(false)}
        onResetSecurity={(nextSecurity) => {
          handleUpdateSecurity(nextSecurity);
          setIsAppLocked(false);
        }}
      />
    );
  }

  if (planSummary.state === "expired" && !planSummary.isAdmin) {
    return (
      <SubscriptionExpiredScreen
        email={cloudUser.email ?? null}
        data={data}
        planSummary={planSummary}
        onRefreshPlan={() => refreshSubscription()}
        onLoggedOut={handleLoggedOut}
      />
    );
  }

  if (!data.security) {
    return (
      <PinSetupScreen
        hasExistingData={hasExistingLocalData}
        loggedInEmail={cloudUser.email ?? null}
        onLogout={async () => {
          const client = getSupabaseClient();
          if (client) {
            await client.auth.signOut();
          }
          handleLoggedOut();
        }}
        onComplete={(security) => {
          handleUpdateSecurity(security);
          setIsAppLocked(false);
        }}
      />
    );
  }

  const tabMeta: Record<AppTab, { title: string; subtitle: string }> = {
    attendance: {
      title: data.profile.businessName || t.tabAttendanceTitle,
      subtitle: t.tabAttendanceSubtitle,
    },
    staff: {
      title: t.tabStaffTitle,
      subtitle: t.tabStaffSubtitle,
    },
    kharcha: {
      title: t.tabKharchaTitle,
      subtitle: t.tabKharchaSubtitle,
    },
  };

  return (
    <div className="min-h-dvh text-[var(--h-text)]">
      <div className="h-shell mx-auto flex min-h-dvh max-w-md flex-col border-x">
        {/* Top App Header with Top-Left Menu / Profile Button */}
        <header className="h-glass-bar sticky top-0 z-30 border-b px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsSideMenuOpen(true)}
                aria-label="Open menu and settings"
                className="h-subtle flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border text-[var(--h-text)] transition active:scale-95"
              >
                {data.profile.photoDataUrl ? (
                  <img
                    src={data.profile.photoDataUrl}
                    alt={data.profile.ownerName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Menu className="h-5 w-5" />
                )}
              </button>

              <div className="min-w-0">
                <h1 className="truncate text-lg font-extrabold leading-tight tracking-tight text-[var(--h-text)]">
                  {tabMeta[activeTab].title}
                </h1>
                <p className="truncate text-[11px] font-medium text-[var(--h-muted)]">
                  {tabMeta[activeTab].subtitle}
                </p>
              </div>
            </div>

            {isOffline || (cloudUser && syncStatus === "offline") ? (
              <span
                style={{
                  backgroundColor: "var(--h-warn-soft)",
                  borderColor: "var(--h-warn-border)",
                  color: "var(--h-warn-text)",
                }}
                className="flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold"
              >
                <WifiOff className="h-3 w-3" />
                {t.offlineBadge}
              </span>
            ) : cloudUser ? (
              <span className="h-accent-pill flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold">
                {syncStatus === "syncing" ? (
                  <>
                    <RefreshCw className="h-3 w-3 animate-spin" />
                    {t.syncingBadge}
                  </>
                ) : (
                  <>
                    <Cloud className="h-3 w-3" />
                    {t.syncedBadge}
                  </>
                )}
              </span>
            ) : (
              <span className="h-accent-pill shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold">
                {t.localSavedBadge}
              </span>
            )}
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 px-4 pb-24 pt-4">
          {pwaInstall.showOneTimeBanner && (
            <PwaInstallBanner
              language={data.language}
              onInstall={pwaInstall.promptInstall}
              onDismiss={pwaInstall.dismissOneTimeBanner}
            />
          )}

          {!planSummary.isAdmin &&
            planSummary.state !== "expired" &&
            planSummary.isExpiringSoon && (
              <div
                style={{
                  backgroundColor: "var(--h-danger-soft)",
                  borderColor: "var(--h-danger-border)",
                  color: "var(--h-danger-text)",
                }}
                className="mb-4 flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <p className="text-xs font-bold leading-snug">
                    {planSummary.state === "trial"
                      ? `Free Trial ${planSummary.daysLeft} din mein khatam hoga! Rs 49/mahina mein chalu karein.`
                      : `Aapka plan ${planSummary.daysLeft} din mein khatam hoga! Rs 49/mahina mein renew karein.`}
                  </p>
                </div>
                <a
                  href={buildRenewWhatsAppUrl(cloudUser.email)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-accent-btn flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold transition active:scale-95"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Renew
                </a>
              </div>
            )}

          {unmarkedTodayCount > 0 &&
            !(activeTab === "attendance" && attendanceSubView === "haziri") && (
              <div
                style={{
                  backgroundColor: "var(--h-warn-soft)",
                  borderColor: "var(--h-warn-border)",
                  color: "var(--h-warn-text)",
                }}
                className="mb-4 flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <BellRing className="h-4 w-4 shrink-0" />
                  <p className="truncate text-xs font-bold">
                    {t.reminderBannerPending(unmarkedTodayCount)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("attendance");
                    setAttendanceSubView("haziri");
                  }}
                  className="h-accent-btn shrink-0 rounded-xl px-3 py-1.5 text-xs font-extrabold transition active:scale-95"
                >
                  {t.reminderBannerAction}
                </button>
              </div>
            )}

          <div key={activeTab} className="h-animate-tab">
            {activeTab === "attendance" && (
              <AttendanceTab
                data={data}
                selectedStaffId={selectedStaffId}
                onSelectStaff={setSelectedStaffId}
                subView={attendanceSubView}
                onChangeSubView={setAttendanceSubView}
                onSaveDay={handleSaveAttendance}
                onDeleteDay={handleDeleteAttendance}
                isAdminUnlocked={isAdminUnlocked}
                adminSecondsLeft={adminSecondsLeft}
                onRequireAdmin={handleRequireAdmin}
                onLockAdminNow={() => setAdminUnlockedUntil(null)}
                externalOverlayOpen={isSideMenuOpen || Boolean(pendingAdminAction)}
              />
            )}

            {activeTab === "staff" && (
              <StaffTab
                ownerName={data.profile.ownerName || data.security.ownerName}
                businessName={data.profile.businessName}
                staff={data.staff}
                staffAttendance={data.staffAttendance}
                advances={data.advances}
                overtimeEntries={data.overtimeEntries}
                bonusEntries={data.bonusEntries}
                language={data.language}
                theme={data.theme}
                onAddStaff={handleAddStaff}
                onUpdateStaff={handleUpdateStaff}
                onDeleteStaff={handleDeleteStaff}
                onViewStaffCalendar={(staffId) => {
                  setSelectedStaffId(staffId);
                  setAttendanceSubView("calendar");
                  setActiveTab("attendance");
                }}
                onAddAdvance={handleAddAdvance}
                onDeleteAdvance={handleDeleteAdvance}
                onAddOvertime={handleAddOvertime}
                onDeleteOvertime={handleDeleteOvertime}
                onAddBonus={handleAddBonus}
                onDeleteBonus={handleDeleteBonus}
                onRequireAdmin={handleRequireAdmin}
              />
            )}

            {activeTab === "kharcha" && (
              <KharchaTab
                data={data}
                onAddExpense={handleAddExpense}
                onUpdateExpense={handleUpdateExpense}
                onDeleteExpense={handleDeleteExpense}
                onSetBudget={handleSetBudget}
                onRequireAdmin={handleRequireAdmin}
              />
            )}
          </div>
        </main>

        {/* Bottom Navigation Bar (3 Tabs: Attendance, Staff, Kharcha) */}
        <nav
          aria-label="Main navigation"
          className="h-glass-bar fixed bottom-0 left-1/2 z-40 w-full max-w-md -translate-x-1/2 border-t px-2 pb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid grid-cols-3 gap-1.5 py-1.5">
            <button
              type="button"
              onClick={() => setActiveTab("attendance")}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-2xl transition active:scale-95 ${
                activeTab === "attendance"
                  ? "h-accent-pill"
                  : "text-[var(--h-muted)] hover:text-[var(--h-text)]"
              }`}
            >
              <CalendarDays className="h-5 w-5" />
              <span className="text-xs font-bold">{t.navAttendance}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("staff")}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-2xl transition active:scale-95 ${
                activeTab === "staff"
                  ? "h-accent-pill"
                  : "text-[var(--h-muted)] hover:text-[var(--h-text)]"
              }`}
            >
              <Users className="h-5 w-5" />
              <span className="text-xs font-bold">{t.navStaff}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("kharcha")}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-2xl transition active:scale-95 ${
                activeTab === "kharcha"
                  ? "h-accent-pill"
                  : "text-[var(--h-muted)] hover:text-[var(--h-text)]"
              }`}
            >
              <IndianRupee className="h-5 w-5" />
              <span className="text-xs font-bold">{t.navKharcha}</span>
            </button>
          </div>
        </nav>
      </div>

      {/* Left Slide-In Settings & Profile Menu */}
      <SideMenuDrawer
        isOpen={isSideMenuOpen}
        onClose={() => setIsSideMenuOpen(false)}
        data={data}
        onUpdateProfile={handleUpdateProfile}
        onImportData={handleImportData}
        onClearAll={handleClearAll}
        onUpdateSecurity={handleUpdateSecurity}
        onSetLanguage={handleSetLanguage}
        onSetReminderTime={handleSetReminderTime}
        onSetTheme={handleSetTheme}
        onRequireAdmin={handleRequireAdmin}
        isAdminUnlocked={isAdminUnlocked}
        adminSecondsLeft={adminSecondsLeft}
        onLockAdminNow={() => setAdminUnlockedUntil(null)}
        onLockAppNow={() => {
          setAdminUnlockedUntil(null);
          setIsAppLocked(true);
        }}
        cloudUser={cloudUser}
        syncStatus={isOffline ? "offline" : syncStatus}
        isPasswordRecovery={isPasswordRecovery}
        onSyncNow={() => runCloudSync()}
        onClearPasswordRecovery={() => setIsPasswordRecovery(false)}
        planSummary={planSummary}
        onRefreshPlan={() => refreshSubscription()}
        onLoggedOut={handleLoggedOut}
        isPwaInstalled={pwaInstall.isInstalled}
        onInstallApp={pwaInstall.promptInstall}
      />

      {pendingAdminAction && data.security && (
        <AdminPinModal
          reason={pendingAdminAction.reason}
          security={data.security}
          onSuccess={handleAdminUnlockSuccess}
          onClose={() => setPendingAdminAction(null)}
        />
      )}
    </div>
  );
}
