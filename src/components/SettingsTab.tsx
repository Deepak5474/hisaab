"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  History,
  KeyRound,
  Languages,
  Lock,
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
import { AppLanguage, HisaabData, SecurityConfig } from "@/types/hisaab";
import { MonthNavigator } from "./MonthNavigator";

interface SettingsTabProps {
  data: HisaabData;
  onImportData: (nextData: HisaabData) => void;
  onClearAll: () => void;
  onUpdateSecurity: (nextSecurity: SecurityConfig) => void;
  onSetLanguage: (language: AppLanguage) => void;
  onSetReminderTime: (time: string) => void;
  onRequireAdmin: (reason: string, action: () => void) => void;
  isAdminUnlocked: boolean;
  adminSecondsLeft: number;
  onLockAdminNow: () => void;
  onLockAppNow: () => void;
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
  onRequireAdmin,
  isAdminUnlocked,
  adminSecondsLeft,
  onLockAdminNow,
  onLockAppNow,
}: SettingsTabProps) {
  const t = getStrings(data.language);
  const now = new Date();
  const [csvYear, setCsvYear] = useState(now.getFullYear());
  const [csvMonthIndex, setCsvMonthIndex] = useState(now.getMonth());
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  // Change PIN modal state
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
          className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm ${
            statusMessage.type === "success"
              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
              : "border-rose-500/40 bg-rose-500/15 text-rose-200"
          }`}
        >
          {statusMessage.type === "success" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Language Selector: Hinglish & Hindi */}
      <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-white">
            <Languages className="h-4 w-4 text-emerald-400" />
            {t.languageTitle}
          </h3>
          <p className="text-xs text-slate-400">{t.languageDesc}</p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onSetLanguage("hinglish")}
            className={`flex h-12 items-center justify-center rounded-2xl border text-sm font-extrabold transition active:scale-95 ${
              data.language === "hinglish"
                ? "border-emerald-400 bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40"
                : "border-slate-700 bg-slate-800 text-slate-300"
            }`}
          >
            Hinglish
          </button>
          <button
            type="button"
            onClick={() => onSetLanguage("hindi")}
            className={`flex h-12 items-center justify-center rounded-2xl border text-sm font-extrabold transition active:scale-95 ${
              data.language === "hindi"
                ? "border-emerald-400 bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40"
                : "border-slate-700 bg-slate-800 text-slate-300"
            }`}
          >
            हिन्दी (Hindi)
          </button>
        </div>
      </div>

      {/* Daily Attendance Reminder (.ics) */}
      <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-white">
            <BellRing className="h-4 w-4 text-amber-400" />
            {t.dailyReminderTitle}
          </h3>
          <p className="text-xs text-slate-400">{t.dailyReminderDesc}</p>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5">
          <label
            htmlFor="reminder-time"
            className="text-xs font-semibold text-slate-300"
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
            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm font-bold text-white focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={handleDownloadIcs}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-amber-500/40 bg-amber-500/15 text-sm font-extrabold text-amber-200 transition active:scale-[0.98] hover:bg-amber-500/25"
        >
          <BellRing className="h-4 w-4 text-amber-400" />
          {t.downloadIcsBtn}
        </button>
      </div>

      {/* Security & PIN Section */}
      {data.security && (
        <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold text-white">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                {t.pinSecurityTitle} ({data.security.ownerName})
              </h3>
              <p className="text-xs text-slate-400">{t.pinSecurityDesc}</p>
            </div>
            <button
              type="button"
              onClick={onLockAppNow}
              className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
            >
              <Lock className="h-3.5 w-3.5 text-emerald-400" />
              {t.lockAppBtn}
            </button>
          </div>

          {isAdminUnlocked && (
            <div className="flex items-center justify-between rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              <span>
                Admin Unlocked ({Math.floor(adminSecondsLeft / 60)}:
                {String(adminSecondsLeft % 60).padStart(2, "0")})
              </span>
              <button
                type="button"
                onClick={onLockAdminNow}
                className="font-bold text-amber-300 underline"
              >
                Lock Admin
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => openChangePinModal("app")}
              className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-800 text-sm font-bold text-white transition active:scale-[0.98] hover:bg-slate-700"
            >
              <KeyRound className="h-4 w-4 text-emerald-400" />
              {t.changeAppPinBtn}
            </button>
            <button
              type="button"
              onClick={() => openChangePinModal("admin")}
              className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-amber-500/35 bg-amber-500/10 text-sm font-bold text-amber-200 transition active:scale-[0.98] hover:bg-amber-500/20"
            >
              <KeyRound className="h-4 w-4 text-amber-400" />
              {t.changeAdminPinBtn}
            </button>
          </div>
        </div>
      )}

      {/* Current Storage Summary */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
        <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
          {t.storageSummaryTitle}
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
            <p className="text-lg font-extrabold text-emerald-400">
              {staffCount}
            </p>
            <p className="text-[11px] text-slate-400">{t.navStaff}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
            <p className="text-lg font-extrabold text-white">
              {attendanceCount}
            </p>
            <p className="text-[11px] text-slate-400">{t.navAttendance}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
            <p className="text-lg font-extrabold text-white">{expenseCount}</p>
            <p className="text-[11px] text-slate-400">{t.navKharcha}</p>
          </div>
        </div>
      </div>

      {/* Back-Date Attendance Change Log */}
      <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-white">
              <History className="h-4 w-4 text-sky-400" />
              {t.changeLogTitle}
            </h3>
            <p className="text-xs text-slate-400">
              ({data.changeLog.length})
            </p>
          </div>
          {data.changeLog.length > 5 && (
            <button
              type="button"
              onClick={() => setShowAllLogs((prev) => !prev)}
              className="text-xs font-bold text-emerald-400"
            >
              {showAllLogs ? "Kam dikhao" : "Sab dikhao"}
            </button>
          )}
        </div>

        {data.changeLog.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-800 bg-slate-950/50 px-3 py-4 text-center text-xs text-slate-500">
            Abhi tak koi back-date attendance change nahi hua hai.
          </p>
        ) : (
          <div className="space-y-2">
            {visibleLogs.map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-white">
                    {entry.staffName} • {entry.dateEdited}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {formatChangeLogTime(entry.changedAt)}
                  </span>
                </div>
                <p className="mt-1 text-slate-300">
                  <span className="text-slate-400">{entry.oldStatus}</span>{" "}
                  <span className="text-emerald-400">→</span>{" "}
                  <strong className="text-white">{entry.newStatus}</strong>
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Excel CSV Export */}
      <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
        <div>
          <h3 className="text-base font-bold text-white">
            {t.csvExportTitle}
          </h3>
          <p className="text-xs text-slate-400">{t.csvExportDesc}</p>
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
          className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 text-sm font-extrabold text-slate-950 transition active:scale-[0.98] hover:bg-emerald-400"
        >
          <FileSpreadsheet className="h-5 w-5" />
          {getMonthLabel(csvYear, csvMonthIndex)} CSV Download
        </button>
      </div>

      {/* JSON Backup & Restore */}
      <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
        <div>
          <h3 className="text-base font-bold text-white">
            {t.jsonBackupTitle}
          </h3>
          <p className="text-xs text-slate-400">{t.jsonBackupDesc}</p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-800 text-sm font-bold text-white transition active:scale-[0.98] hover:bg-slate-700"
          >
            <Download className="h-4 w-4 text-emerald-400" />
            JSON Backup Export
          </button>

          <button
            type="button"
            onClick={handleImportButtonClick}
            className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-800 text-sm font-bold text-white transition active:scale-[0.98] hover:bg-slate-700"
          >
            <Upload className="h-4 w-4 text-sky-400" />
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

      {/* PWA Home Screen Tip */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <Smartphone className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">
              Android Home Screen par Install Karein
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Chrome mein upar right corner ke <strong>⋮</strong> menu par tap
              karein aur{" "}
              <strong className="text-slate-200">
                Add to Home screen / Install app
              </strong>{" "}
              chunein. Data sirf aapke phone mein save hota hai — bina internet
              bhi chalega!
            </p>
          </div>
        </div>
      </div>

      {/* Clear All Data */}
      <div className="rounded-2xl border border-rose-500/30 bg-rose-950/20 p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-rose-300">
              {t.clearAllTitle}
            </h3>
            <p className="text-xs text-slate-400">
              Sab staff, attendance, advance, kharche, log aur PIN settings
              delete hongi
            </p>
          </div>
          {!confirmClearOpen && (
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 text-xs font-bold text-rose-300 transition active:scale-95 hover:bg-rose-500/25"
            >
              <Trash2 className="h-4 w-4" />
              {t.clearAllBtn}
            </button>
          )}
        </div>

        {confirmClearOpen && (
          <div className="mt-3 rounded-xl border border-rose-500/40 bg-slate-950/80 p-3">
            <p className="text-xs font-semibold text-rose-200">
              Pakka delete karna hai? Pehle JSON Backup download karna achha
              rahega — ye action wapas nahi ho sakta.
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="flex-1 rounded-xl bg-slate-800 py-2.5 text-xs font-bold text-slate-200"
              >
                Nahi, Ruko
              </button>
              <button
                type="button"
                onClick={handleConfirmClearAll}
                className="flex-1 rounded-xl bg-rose-500 py-2.5 text-xs font-extrabold text-white"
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
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setPinModalType(null)}
        >
          <form
            onSubmit={handlePinChangeSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-3xl border border-slate-800 bg-slate-900 p-5 pb-7 shadow-2xl sm:rounded-3xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {pinModalType === "app"
                  ? t.changeAppPinBtn
                  : t.changeAdminPinBtn}
              </h3>
              <button
                type="button"
                onClick={() => setPinModalType(null)}
                aria-label="Band karein"
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-slate-300"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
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
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-3 text-center text-lg font-extrabold tracking-[0.4em] text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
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
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-center text-lg font-extrabold tracking-[0.4em] text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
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
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-center text-lg font-extrabold tracking-[0.4em] text-white"
                  />
                </div>
              </div>
            </div>

            {pinModalError && (
              <p className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-300">
                {pinModalError}
              </p>
            )}

            <button
              type="submit"
              disabled={isUpdatingPin}
              className="mt-5 flex h-12 w-full items-center justify-center rounded-2xl bg-emerald-500 text-base font-extrabold text-slate-950 transition active:scale-95 disabled:opacity-50"
            >
              {isUpdatingPin ? "Update Ho Raha Hai..." : "PIN Update Karein"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
