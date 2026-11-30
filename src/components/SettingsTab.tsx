"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  BellRing,
  Check,
  CheckCircle2,
  Crown,
  Download,
  FileSpreadsheet,
  History,
  KeyRound,
  Languages,
  Lock,
  MessageCircle,
  Palette,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { generateSaltHex, hashSecret, verifySecret } from "@/lib/crypto";
import {
  getMonthLabel,
  getTodayKey,
  shiftMonth,
  toMonthKey,
} from "@/lib/format";
import { getStrings } from "@/lib/i18n";
import { buildDailyReminderIcs } from "@/lib/reminder";
import {
  buildJsonBackupPayload,
  buildMonthCsv,
  sanitizeHisaabData,
} from "@/lib/storage";
import {
  buildRenewWhatsAppUrl,
  formatPlanDateDDMMYYYY,
  formatPlanStatusText,
} from "@/lib/subscription";
import { APP_THEMES, getThemeDesc, getThemeLabel } from "@/lib/themes";
import {
  AppLanguage,
  AppTheme,
  HisaabData,
  PlanSummary,
  SecurityConfig,
  SyncStatus,
} from "@/types/hisaab";
import { AdminSubscriptionsPanel } from "./AdminSubscriptionsPanel";
import { CloudSyncCard, CloudUserInfo } from "./CloudSyncCard";
import { MonthNavigator } from "./MonthNavigator";

interface SettingsTabProps {
  data: HisaabData;
  onImportData: (nextData: HisaabData) => void;
  onClearAll: () => void;
  onUpdateSecurity: (nextSecurity: SecurityConfig) => void;
  onSetLanguage: (language: AppLanguage) => void;
  onSetReminderTime: (time: string) => void;
  onSetTheme: (theme: AppTheme) => void;
  onRequireAdmin: (reason: string, action: () => void) => void;
  isAdminUnlocked: boolean;
  adminSecondsLeft: number;
  onLockAdminNow: () => void;
  onLockAppNow: () => void;
  cloudUser: CloudUserInfo | null;
  syncStatus: SyncStatus;
  isPasswordRecovery: boolean;
  onSyncNow: () => Promise<void>;
  onClearPasswordRecovery: () => void;
  planSummary: PlanSummary;
  onRefreshPlan: () => Promise<void>;
  onLoggedOut: () => void;
  isPwaInstalled: boolean;
  onInstallApp: () => Promise<"accepted" | "dismissed" | "unavailable">;
}

function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function countAllAttendanceEntries(data: HisaabData): number {
  return Object.values(data.staffAttendance).reduce(
    (sum, records) => sum + Object.keys(records).length,
    0
  );
}

function formatChangeLogTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function SettingsTab({
  data,
  onImportData,
  onClearAll,
  onUpdateSecurity,
  onSetLanguage,
  onSetReminderTime,
  onSetTheme,
  onRequireAdmin,
  isAdminUnlocked,
  adminSecondsLeft,
  onLockAdminNow,
  onLockAppNow,
  cloudUser,
  syncStatus,
  isPasswordRecovery,
  onSyncNow,
  onClearPasswordRecovery,
  planSummary,
  onRefreshPlan,
  onLoggedOut,
  isPwaInstalled,
  onInstallApp,
}: SettingsTabProps) {
  const [refreshingPlan, setRefreshingPlan] = useState(false);
  const [showInstallFallback, setShowInstallFallback] = useState(false);
  const t = getStrings(data.language);
  const now = new Date();
  const [csvYear, setCsvYear] = useState(now.getFullYear());
  const [csvMonthIndex, setCsvMonthIndex] = useState(now.getMonth());
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const [pinModalType, setPinModalType] = useState<"app" | "admin" | null>(
    null
  );
  const [oldPinInput, setOldPinInput] = useState("");
  const [newPinInput, setNewPinInput] = useState("");
  const [confirmPinInput, setConfirmPinInput] = useState("");
  const [pinModalError, setPinModalError] = useState("");
  const [isUpdatingPin, setIsUpdatingPin] = useState(false);

  const [showAllLogs, setShowAllLogs] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const staffCount = data.staff.length;
  const attendanceCount = countAllAttendanceEntries(data);
  const expenseCount = data.expenses.length;
  const csvMonthKey = toMonthKey(csvYear, csvMonthIndex);

  const openChangePinModal = (type: "app" | "admin") => {
    setPinModalType(type);
    setOldPinInput("");
    setNewPinInput("");
    setConfirmPinInput("");
    setPinModalError("");
  };

  const handlePinChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinModalType || !data.security) return;

    if (!/^\d{4}$/.test(oldPinInput)) {
      setPinModalError("Purana 4-digit PIN daalein.");
      return;
    }
    if (!/^\d{4}$/.test(newPinInput)) {
      setPinModalError("Naya PIN exact 4 digits ka hona chahiye.");
      return;
    }
    if (newPinInput !== confirmPinInput) {
      setPinModalError("Dono naye PIN match nahi hue.");
      return;
    }
    if (newPinInput === oldPinInput) {
      setPinModalError("Naya PIN purane PIN se alag hona chahiye.");
      return;
    }

    setPinModalError("");
    setIsUpdatingPin(true);
    try {
      const sec = data.security;
      const isApp = pinModalType === "app";

      const oldValid = await verifySecret(
        oldPinInput,
        isApp ? sec.appPinHash : sec.adminPinHash,
        isApp ? sec.appPinSalt : sec.adminPinSalt
      );
      if (!oldValid) {
        setPinModalError(
          isApp ? "Purana App PIN galat hai." : "Purana Admin PIN galat hai."
        );
        return;
      }

      const matchesOther = await verifySecret(
        newPinInput,
        isApp ? sec.adminPinHash : sec.appPinHash,
        isApp ? sec.adminPinSalt : sec.appPinSalt
      );
      if (matchesOther) {
        setPinModalError("App PIN aur Admin PIN alag-alag hone chahiye.");
        return;
      }

      const nextSalt = generateSaltHex();
      const nextHash = await hashSecret(newPinInput, nextSalt);
      const nextSecurity: SecurityConfig = isApp
        ? {
            ...sec,
            appPinHash: nextHash,
            appPinSalt: nextSalt,
            updatedAt: new Date().toISOString(),
          }
        : {
            ...sec,
            adminPinHash: nextHash,
            adminPinSalt: nextSalt,
            updatedAt: new Date().toISOString(),
          };

      onUpdateSecurity(nextSecurity);
      setOldPinInput("");
      setNewPinInput("");
      setConfirmPinInput("");
      setPinModalType(null);
      setStatusMessage({
        type: "success",
        text: isApp
          ? "App PIN safaltapoorvak badal gaya!"
          : "Admin PIN safaltapoorvak badal gaya!",
      });
    } finally {
      setIsUpdatingPin(false);
    }
  };

  const handleDownloadIcs = () => {
    const ics = buildDailyReminderIcs(data.reminderTime, data.language);
    triggerFileDownload(
      ics,
      "hisaab-daily-haziri-reminder.ics",
      "text/calendar;charset=utf-8"
    );
    setStatusMessage({
      type: "success",
      text:
        data.language === "hindi"
          ? "कैलेंडर रिमाइंडर (.ics) डाउनलोड हो गया — इसे फ़ोन कैलेंडर में खोलें।"
          : "Calendar reminder (.ics) download ho gaya — phone calendar mein open karke save karein.",
    });
  };

  const handleExportJson = () => {
    const backupPayload = buildJsonBackupPayload(data);
    const json = JSON.stringify(backupPayload, null, 2);
    const filename = `hisaab-backup-${getTodayKey()}.json`;
    triggerFileDownload(json, filename, "application/json;charset=utf-8");
    setStatusMessage({
      type: "success",
      text: `Backup download ho gaya: ${filename}`,
    });
  };

  const handleImportButtonClick = () => {
    onRequireAdmin("Backup import karne ke liye Admin PIN daalein", () => {
      fileInputRef.current?.click();
    });
  };

  const handleImportJsonFile = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const cleanData = sanitizeHisaabData(parsed);
      const mergedData: HisaabData = {
        ...cleanData,
        security: cleanData.security ?? data.security,
      };
      onImportData(mergedData);
      setStatusMessage({
        type: "success",
        text: `Data restore ho gaya! (${mergedData.staff.length} staff, ${countAllAttendanceEntries(
          mergedData
        )} attendance entries, ${mergedData.expenses.length} kharche)`,
      });
    } catch {
      setStatusMessage({
        type: "error",
        text: "Invalid backup file. Sirf Hisaab ki valid JSON file chunein.",
      });
    }
  };

  const handleExportCsv = () => {
    const csv = buildMonthCsv(data, csvMonthKey);
    const filename = `hisaab-${csvMonthKey}.csv`;
    triggerFileDownload(csv, filename, "text/csv;charset=utf-8");
    setStatusMessage({
      type: "success",
      text: `${getMonthLabel(
        csvYear,
        csvMonthIndex
      )} ki Excel CSV download ho gayi!`,
    });
  };

  const handleConfirmClearAll = () => {
    onRequireAdmin("Saara data delete karne ke liye Admin PIN daalein", () => {
      onClearAll();
      setConfirmClearOpen(false);
    });
  };

  const handleShiftCsvMonth = (delta: number) => {
    const next = shiftMonth(csvYear, csvMonthIndex, delta);
    setCsvYear(next.year);
    setCsvMonthIndex(next.monthIndex);
  };

  const visibleLogs = showAllLogs
    ? data.changeLog
    : data.changeLog.slice(0, 5);

  return (
    <div className="space-y-4">
      {statusMessage && (
        <div
          style={
            statusMessage.type === "success"
              ? {
                  backgroundColor: "var(--h-accent-soft)",
                  borderColor: "var(--h-accent-border)",
                  color: "var(--h-accent-text)",
                }
              : {
                  backgroundColor: "var(--h-danger-soft)",
                  borderColor: "var(--h-danger-border)",
                  color: "var(--h-danger-text)",
                }
          }
          className="flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm"
        >
          {statusMessage.type === "success" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Subscription / Plan Status */}
      {cloudUser && (
        <div className="h-glass-surface space-y-3 p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold text-[var(--h-text)]">
                <Crown className="h-4 w-4 text-[var(--h-accent-text)]" />
                Hisaab Plan (Rs 49/mahina)
              </h3>
              <p className="mt-0.5 text-sm font-extrabold text-[var(--h-accent-text)]">
                {formatPlanStatusText(planSummary)}
              </p>
              {planSummary.endAtIso && planSummary.state !== "active" && (
                <p className="text-[11px] text-[var(--h-muted)]">
                  End Date: {formatPlanDateDDMMYYYY(planSummary.endAtIso)}
                  {planSummary.fromCache ? " • Cached offline" : ""}
                </p>
              )}
            </div>

            <button
              type="button"
              disabled={refreshingPlan}
              onClick={async () => {
                setRefreshingPlan(true);
                try {
                  await onRefreshPlan();
                } finally {
                  setRefreshingPlan(false);
                }
              }}
              aria-label="Refresh plan status"
              className="h-subtle flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-[var(--h-text)] transition active:scale-95 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshingPlan ? "animate-spin" : ""}`}
              />
            </button>
          </div>

          {(planSummary.state !== "active" || planSummary.isExpiringSoon) &&
            !planSummary.isAdmin && (
              <a
                href={buildRenewWhatsAppUrl(cloudUser.email)}
                target="_blank"
                rel="noopener noreferrer"
                className="h-accent-btn flex h-10 w-full items-center justify-center gap-2 rounded-xl text-xs font-extrabold transition active:scale-[0.98]"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp pe Plan Renew Karein (Rs 49/mahina)
              </a>
            )}
        </div>
      )}

      {/* Admin Subscriptions Section (only visible to admin email) */}
      {planSummary.isAdmin && (
        <AdminSubscriptionsPanel
          language={data.language}
          onSelfSubscriptionUpdated={onRefreshPlan}
        />
      )}

      {/* Cloud Sync & Login */}
      <CloudSyncCard
        user={cloudUser}
        syncStatus={syncStatus}
        isPasswordRecovery={isPasswordRecovery}
        language={data.language}
        onSyncNow={onSyncNow}
        onClearPasswordRecovery={onClearPasswordRecovery}
        onLoggedOut={onLoggedOut}
      />

      {/* Theme Selector (5 choices with small colour previews) */}
      <div className="h-glass-surface space-y-3 p-4">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-[var(--h-text)]">
            <Palette className="h-4 w-4 text-[var(--h-accent-text)]" />
            {t.themeTitle}
          </h3>
          <p className="text-xs text-[var(--h-muted)]">{t.themeDesc}</p>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {APP_THEMES.map((themeItem) => {
            const isSelected = data.theme === themeItem.id;
            return (
              <button
                key={themeItem.id}
                type="button"
                onClick={() => onSetTheme(themeItem.id)}
                className={`flex items-center justify-between gap-2.5 rounded-2xl border p-3 text-left transition active:scale-[0.98] ${
                  isSelected
                    ? "h-accent-pill ring-2 ring-[var(--h-accent)]"
                    : "h-subtle text-[var(--h-text)]"
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  {/* Mini Theme Swatch */}
                  <div
                    style={{ background: themeItem.previewBg }}
                    className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/25 shadow-sm"
                  >
                    <div
                      style={{ backgroundColor: themeItem.previewCard }}
                      className="flex h-6 w-6 flex-col items-center justify-center rounded-md border border-white/20"
                    >
                      <span
                        style={{ backgroundColor: themeItem.previewAccent }}
                        className="h-2.5 w-2.5 rounded-full"
                      />
                    </div>
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold text-[var(--h-text)]">
                      {getThemeLabel(themeItem, data.language)}
                    </p>
                    <p className="truncate text-[11px] text-[var(--h-muted)]">
                      {getThemeDesc(themeItem, data.language)}
                    </p>
                  </div>
                </div>

                {isSelected && (
                  <span className="h-accent-btn flex h-6 w-6 shrink-0 items-center justify-center rounded-full">
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Language Selector: Hinglish & Hindi */}
      <div className="h-glass-surface space-y-3 p-4">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-[var(--h-text)]">
            <Languages className="h-4 w-4 text-[var(--h-accent-text)]" />
            {t.languageTitle}
          </h3>
          <p className="text-xs text-[var(--h-muted)]">{t.languageDesc}</p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onSetLanguage("hinglish")}
            className={`flex h-12 items-center justify-center rounded-2xl border text-sm font-extrabold transition active:scale-95 ${
              data.language === "hinglish"
                ? "h-accent-pill ring-1 ring-[var(--h-accent)]"
                : "h-subtle text-[var(--h-text-2)]"
            }`}
          >
            Hinglish
          </button>
          <button
            type="button"
            onClick={() => onSetLanguage("hindi")}
            className={`flex h-12 items-center justify-center rounded-2xl border text-sm font-extrabold transition active:scale-95 ${
              data.language === "hindi"
                ? "h-accent-pill ring-1 ring-[var(--h-accent)]"
                : "h-subtle text-[var(--h-text-2)]"
            }`}
          >
            हिन्दी (Hindi)
          </button>
        </div>
      </div>

      {/* Daily Attendance Reminder (.ics) */}
      <div className="h-glass-surface space-y-3 p-4">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-[var(--h-text)]">
            <BellRing className="h-4 w-4 text-[var(--h-warn-text)]" />
            {t.dailyReminderTitle}
          </h3>
          <p className="text-xs text-[var(--h-muted)]">{t.dailyReminderDesc}</p>
        </div>

        <div className="h-subtle flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5">
          <label
            htmlFor="reminder-time"
            className="text-xs font-semibold text-[var(--h-text-2)]"
          >
            {t.reminderTimeLabel}
          </label>
          <input
            id="reminder-time"
            type="time"
            value={data.reminderTime}
            onChange={(e) => {
              if (e.target.value) onSetReminderTime(e.target.value);
            }}
            className="h-input rounded-xl px-3 py-1.5 text-sm font-bold focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={handleDownloadIcs}
          style={{
            backgroundColor: "var(--h-warn-soft)",
            borderColor: "var(--h-warn-border)",
            color: "var(--h-warn-text)",
          }}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border text-sm font-extrabold transition active:scale-[0.98]"
        >
          <BellRing className="h-4 w-4" />
          {t.downloadIcsBtn}
        </button>
      </div>

      {/* Security & PIN Section */}
      {data.security && (
        <div className="h-glass-surface space-y-3 p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold text-[var(--h-text)]">
                <ShieldCheck className="h-4 w-4 text-[var(--h-accent-text)]" />
                {t.pinSecurityTitle} ({data.security.ownerName})
              </h3>
              <p className="text-xs text-[var(--h-muted)]">
                {t.pinSecurityDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={onLockAppNow}
              className="h-subtle flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold text-[var(--h-text)]"
            >
              <Lock className="h-3.5 w-3.5 text-[var(--h-accent-text)]" />
              {t.lockAppBtn}
            </button>
          </div>

          {isAdminUnlocked && (
            <div
              style={{
                backgroundColor: "var(--h-warn-soft)",
                borderColor: "var(--h-warn-border)",
                color: "var(--h-warn-text)",
              }}
              className="flex items-center justify-between rounded-xl border px-3 py-2 text-xs"
            >
              <span>
                Admin Unlocked ({Math.floor(adminSecondsLeft / 60)}:
                {String(adminSecondsLeft % 60).padStart(2, "0")})
              </span>
              <button
                type="button"
                onClick={onLockAdminNow}
                className="font-bold underline"
              >
                Lock Admin
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => openChangePinModal("app")}
              className="h-subtle flex h-12 items-center justify-center gap-2 rounded-2xl border text-sm font-bold text-[var(--h-text)] transition active:scale-[0.98]"
            >
              <KeyRound className="h-4 w-4 text-[var(--h-accent-text)]" />
              {t.changeAppPinBtn}
            </button>
            <button
              type="button"
              onClick={() => openChangePinModal("admin")}
              style={{
                backgroundColor: "var(--h-warn-soft)",
                borderColor: "var(--h-warn-border)",
                color: "var(--h-warn-text)",
              }}
              className="flex h-12 items-center justify-center gap-2 rounded-2xl border text-sm font-bold transition active:scale-[0.98]"
            >
              <KeyRound className="h-4 w-4" />
              {t.changeAdminPinBtn}
            </button>
          </div>
        </div>
      )}

      {/* Current Storage Summary */}
      <div className="h-glass-surface p-4">
        <p className="text-xs font-medium uppercase tracking-wider text-[var(--h-muted)]">
          {t.storageSummaryTitle}
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="h-subtle rounded-xl border p-2.5">
            <p className="text-lg font-extrabold text-[var(--h-accent-text)]">
              {staffCount}
            </p>
            <p className="text-[11px] text-[var(--h-muted)]">{t.navStaff}</p>
          </div>
          <div className="h-subtle rounded-xl border p-2.5">
            <p className="text-lg font-extrabold text-[var(--h-text)]">
              {attendanceCount}
            </p>
            <p className="text-[11px] text-[var(--h-muted)]">
              {t.navAttendance}
            </p>
          </div>
          <div className="h-subtle rounded-xl border p-2.5">
            <p className="text-lg font-extrabold text-[var(--h-text)]">
              {expenseCount}
            </p>
            <p className="text-[11px] text-[var(--h-muted)]">{t.navKharcha}</p>
          </div>
        </div>
      </div>

      {/* Back-Date Attendance Change Log */}
      <div className="h-glass-surface space-y-3 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-[var(--h-text)]">
              <History className="h-4 w-4 text-[var(--h-info-text)]" />
              {t.changeLogTitle}
            </h3>
            <p className="text-xs text-[var(--h-muted)]">
              ({data.changeLog.length})
            </p>
          </div>
          {data.changeLog.length > 5 && (
            <button
              type="button"
              onClick={() => setShowAllLogs((prev) => !prev)}
              className="text-xs font-bold text-[var(--h-accent-text)]"
            >
              {showAllLogs ? "Kam dikhao" : "Sab dikhao"}
            </button>
          )}
        </div>

        {data.changeLog.length === 0 ? (
          <p className="h-subtle rounded-xl border border-dashed px-3 py-4 text-center text-xs text-[var(--h-muted)]">
            Abhi tak koi back-date attendance change nahi hua hai.
          </p>
        ) : (
          <div className="space-y-2">
            {visibleLogs.map((entry) => (
              <div
                key={entry.id}
                className="h-subtle rounded-xl border px-3 py-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[var(--h-text)]">
                    {entry.staffName} • {entry.dateEdited}
                  </span>
                  <span className="text-[11px] text-[var(--h-muted)]">
                    {formatChangeLogTime(entry.changedAt)}
                  </span>
                </div>
                <p className="mt-1 text-[var(--h-text-2)]">
                  <span className="text-[var(--h-muted)]">
                    {entry.oldStatus}
                  </span>{" "}
                  <span className="text-[var(--h-accent-text)]">→</span>{" "}
                  <strong className="text-[var(--h-text)]">
                    {entry.newStatus}
                  </strong>
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Excel CSV Export */}
      <div className="h-glass-surface space-y-3 p-4">
        <div>
          <h3 className="text-base font-bold text-[var(--h-text)]">
            {t.csvExportTitle}
          </h3>
          <p className="text-xs text-[var(--h-muted)]">{t.csvExportDesc}</p>
        </div>

        <MonthNavigator
          year={csvYear}
          monthIndex={csvMonthIndex}
          onPrev={() => handleShiftCsvMonth(-1)}
          onNext={() => handleShiftCsvMonth(1)}
        />

        <button
          type="button"
          onClick={handleExportCsv}
          className="h-accent-btn flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-sm font-extrabold transition active:scale-[0.98]"
        >
          <FileSpreadsheet className="h-5 w-5" />
          {getMonthLabel(csvYear, csvMonthIndex)} CSV Download
        </button>
      </div>

      {/* JSON Backup & Restore */}
      <div className="h-glass-surface space-y-3 p-4">
        <div>
          <h3 className="text-base font-bold text-[var(--h-text)]">
            {t.jsonBackupTitle}
          </h3>
          <p className="text-xs text-[var(--h-muted)]">{t.jsonBackupDesc}</p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="h-subtle flex h-12 items-center justify-center gap-2 rounded-2xl border text-sm font-bold text-[var(--h-text)] transition active:scale-[0.98]"
          >
            <Download className="h-4 w-4 text-[var(--h-accent-text)]" />
            JSON Backup Export
          </button>

          <button
            type="button"
            onClick={handleImportButtonClick}
            className="h-subtle flex h-12 items-center justify-center gap-2 rounded-2xl border text-sm font-bold text-[var(--h-text)] transition active:scale-[0.98]"
          >
            <Upload className="h-4 w-4 text-[var(--h-info-text)]" />
            JSON Backup Import
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleImportJsonFile}
          className="hidden"
        />
      </div>

      {/* PWA Install Card (hidden when already installed in standalone mode) */}
      {!isPwaInstalled && (
        <div className="h-glass-surface space-y-3 p-4">
          <div className="flex items-start gap-3">
            <div className="h-accent-pill flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[var(--h-text)]">
                Phone par App Install Karein
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--h-muted)]">
                Bina Chrome address bar ke seedhe real Android app ki tarah
                kholne aur offline chalane ke liye install karein.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={async () => {
              const outcome = await onInstallApp();
              if (outcome === "unavailable") {
                setShowInstallFallback(true);
              }
            }}
            className="h-accent-btn flex h-11 w-full items-center justify-center gap-2 rounded-2xl text-sm font-extrabold transition active:scale-[0.98]"
          >
            <Download className="h-4 w-4" />
            App Install karein
          </button>

          {showInstallFallback && (
            <p className="h-subtle rounded-xl border px-3 py-2 text-[11px] leading-relaxed text-[var(--h-muted)]">
              Chrome mein upar right corner ke{" "}
              <strong className="text-[var(--h-text)]">⋮</strong> menu par tap
              karein aur{" "}
              <strong className="text-[var(--h-text)]">
                Install app / Add to Home screen
              </strong>{" "}
              chunein (iPhone Safari mein Share → Add to Home Screen).
            </p>
          )}
        </div>
      )}

      {/* Clear All Data */}
      <div
        style={{
          backgroundColor: "var(--h-danger-soft)",
          borderColor: "var(--h-danger-border)",
        }}
        className="rounded-2xl border p-4"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[var(--h-danger-text)]">
              {t.clearAllTitle}
            </h3>
            <p className="text-xs text-[var(--h-muted)]">
              Sab staff, attendance, advance, kharche, log aur PIN settings
              delete hongi
            </p>
          </div>
          {!confirmClearOpen && (
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              style={{
                borderColor: "var(--h-danger-border)",
                color: "var(--h-danger-text)",
              }}
              className="h-subtle flex h-11 shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold transition active:scale-95"
            >
              <Trash2 className="h-4 w-4" />
              {t.clearAllBtn}
            </button>
          )}
        </div>

        {confirmClearOpen && (
          <div className="h-subtle mt-3 rounded-xl border p-3">
            <p className="text-xs font-semibold text-[var(--h-danger-text)]">
              Pakka delete karna hai? Pehle JSON Backup download karna achha
              rahega — ye action wapas nahi ho sakta.
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="h-subtle flex-1 rounded-xl border py-2.5 text-xs font-bold text-[var(--h-text)]"
              >
                Nahi, Ruko
              </button>
              <button
                type="button"
                onClick={handleConfirmClearAll}
                className="flex-1 rounded-xl bg-rose-600 py-2.5 text-xs font-extrabold text-white"
              >
                Haan, Sab Delete Karo
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Change PIN Modal */}
      {pinModalType && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setPinModalType(null)}
        >
          <form
            onSubmit={handlePinChangeSubmit}
            onClick={(e) => e.stopPropagation()}
            className="h-glass-modal h-animate-modal w-full max-w-md rounded-t-3xl p-5 pb-7 sm:rounded-3xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[var(--h-text)]">
                {pinModalType === "app"
                  ? t.changeAppPinBtn
                  : t.changeAdminPinBtn}
              </h3>
              <button
                type="button"
                onClick={() => setPinModalType(null)}
                aria-label="Band karein"
                className="h-subtle flex h-10 w-10 items-center justify-center rounded-xl border text-[var(--h-text-2)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--h-text-2)]">
                  Purana {pinModalType === "app" ? "App PIN" : "Admin PIN"}
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={oldPinInput}
                  onChange={(e) => {
                    setOldPinInput(
                      e.target.value.replace(/\D/g, "").slice(0, 4)
                    );
                    setPinModalError("");
                  }}
                  placeholder="••••"
                  autoFocus
                  className="h-input w-full rounded-xl px-3.5 py-3 text-center text-lg font-extrabold tracking-[0.4em]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--h-text-2)]">
                    Naya PIN (4 digits)
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={newPinInput}
                    onChange={(e) => {
                      setNewPinInput(
                        e.target.value.replace(/\D/g, "").slice(0, 4)
                      );
                      setPinModalError("");
                    }}
                    placeholder="••••"
                    className="h-input w-full rounded-xl px-3 py-3 text-center text-lg font-extrabold tracking-[0.4em]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--h-text-2)]">
                    Dobara Daalein
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={confirmPinInput}
                    onChange={(e) => {
                      setConfirmPinInput(
                        e.target.value.replace(/\D/g, "").slice(0, 4)
                      );
                      setPinModalError("");
                    }}
                    placeholder="••••"
                    className="h-input w-full rounded-xl px-3 py-3 text-center text-lg font-extrabold tracking-[0.4em]"
                  />
                </div>
              </div>
            </div>

            {pinModalError && (
              <p
                style={{
                  backgroundColor: "var(--h-danger-soft)",
                  borderColor: "var(--h-danger-border)",
                  color: "var(--h-danger-text)",
                }}
                className="mt-3 rounded-xl border px-3 py-2 text-xs font-semibold"
              >
                {pinModalError}
              </p>
            )}

            <button
              type="submit"
              disabled={isUpdatingPin}
              className="h-accent-btn mt-5 flex h-12 w-full items-center justify-center rounded-2xl text-base font-extrabold transition active:scale-95 disabled:opacity-50"
            >
              {isUpdatingPin ? "Update Ho Raha Hai..." : "PIN Update Karein"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
