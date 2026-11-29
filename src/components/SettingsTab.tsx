"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Smartphone,
  Trash2,
  Upload,
} from "lucide-react";
import {
  getMonthLabel,
  getTodayKey,
  shiftMonth,
  toMonthKey,
} from "@/lib/format";
import {
  buildJsonBackupPayload,
  buildMonthCsv,
  sanitizeHisaabData,
} from "@/lib/storage";
import { HisaabData } from "@/types/hisaab";
import { MonthNavigator } from "./MonthNavigator";

interface SettingsTabProps {
  data: HisaabData;
  onImportData: (nextData: HisaabData) => void;
  onClearAll: () => void;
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

export function SettingsTab({
  data,
  onImportData,
  onClearAll,
}: SettingsTabProps) {
  const now = new Date();
  const [csvYear, setCsvYear] = useState(now.getFullYear());
  const [csvMonthIndex, setCsvMonthIndex] = useState(now.getMonth());
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const staffCount = data.staff.length;
  const attendanceCount = countAllAttendanceEntries(data);
  const expenseCount = data.expenses.length;
  const csvMonthKey = toMonthKey(csvYear, csvMonthIndex);

  const handleExportJson = () => {
    const backupPayload = buildJsonBackupPayload(data);
    const json = JSON.stringify(backupPayload, null, 2);
    const filename = `hisaab-backup-${getTodayKey()}.json`;
    triggerFileDownload(json, filename, "application/json;charset=utf-8");
    setStatusMessage({
      type: "success",
      text: `Backup download ho gaya (with Staff Summary): ${filename}`,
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
      onImportData(cleanData);
      setStatusMessage({
        type: "success",
        text: `Data restore ho gaya! (${cleanData.staff.length} staff, ${countAllAttendanceEntries(
          cleanData
        )} attendance entries, ${cleanData.expenses.length} kharche)`,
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
      )} ki Excel CSV (with Staff Summary) download ho gayi!`,
    });
  };

  const handleConfirmClearAll = () => {
    onClearAll();
    setConfirmClearOpen(false);
    setStatusMessage({
      type: "success",
      text: "Saara data safai se delete ho gaya.",
    });
  };

  const handleShiftCsvMonth = (delta: number) => {
    const next = shiftMonth(csvYear, csvMonthIndex, delta);
    setCsvYear(next.year);
    setCsvMonthIndex(next.monthIndex);
  };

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

      {/* Current Storage Summary */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
        <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
          Phone Storage Summary
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
            <p className="text-lg font-extrabold text-emerald-400">
              {staffCount}
            </p>
            <p className="text-[11px] text-slate-400">Staff Members</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
            <p className="text-lg font-extrabold text-white">
              {attendanceCount}
            </p>
            <p className="text-[11px] text-slate-400">Attendance</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
            <p className="text-lg font-extrabold text-white">{expenseCount}</p>
            <p className="text-[11px] text-slate-400">Kharcha Entries</p>
          </div>
        </div>
      </div>

      {/* Excel CSV Export */}
      <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
        <div>
          <h3 className="text-base font-bold text-white">
            Excel CSV Export (Month-wise)
          </h3>
          <p className="text-xs text-slate-400">
            Staff salary summary, attendance aur kharche ki Excel file banayein
          </p>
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
          {getMonthLabel(csvYear, csvMonthIndex)} CSV Download Karein
        </button>
      </div>

      {/* JSON Backup & Restore */}
      <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
        <div>
          <h3 className="text-base font-bold text-white">
            JSON Backup & Restore
          </h3>
          <p className="text-xs text-slate-400">
            Staff list, staff summary, attendance aur kharche ka poora backup
            save ya restore karein
          </p>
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
            onClick={() => fileInputRef.current?.click()}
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
              Saara Data Clear Karein
            </h3>
            <p className="text-xs text-slate-400">
              Sab staff, attendance, kharche aur budget delete ho jayega
            </p>
          </div>
          {!confirmClearOpen && (
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 text-xs font-bold text-rose-300 transition active:scale-95 hover:bg-rose-500/25"
            >
              <Trash2 className="h-4 w-4" />
              Clear All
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
    </div>
  );
}
