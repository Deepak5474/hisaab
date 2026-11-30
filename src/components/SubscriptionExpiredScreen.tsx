"use client";

import { useState } from "react";
import {
  Download,
  FileSpreadsheet,
  Lock,
  LogOut,
  MessageCircle,
  RefreshCw,
} from "lucide-react";
import { getMonthLabel, getTodayKey, shiftMonth, toMonthKey } from "@/lib/format";
import { buildJsonBackupPayload, buildMonthCsv } from "@/lib/storage";
import {
  buildRenewWhatsAppUrl,
  formatPlanDateDDMMYYYY,
} from "@/lib/subscription";
import { getSupabaseClient } from "@/lib/supabase";
import { HisaabData, PlanSummary } from "@/types/hisaab";
import { MonthNavigator } from "./MonthNavigator";

interface SubscriptionExpiredScreenProps {
  email: string | null;
  data: HisaabData;
  planSummary: PlanSummary;
  onRefreshPlan: () => Promise<void>;
  onLoggedOut: () => void;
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

export function SubscriptionExpiredScreen({
  email,
  data,
  planSummary,
  onRefreshPlan,
  onLoggedOut,
}: SubscriptionExpiredScreenProps) {
  const now = new Date();
  const [csvYear, setCsvYear] = useState(now.getFullYear());
  const [csvMonthIndex, setCsvMonthIndex] = useState(now.getMonth());
  const [refreshing, setRefreshing] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [notice, setNotice] = useState("");

  const csvMonthKey = toMonthKey(csvYear, csvMonthIndex);
  const whatsAppUrl = buildRenewWhatsAppUrl(email);

  const handleShiftCsvMonth = (delta: number) => {
    const next = shiftMonth(csvYear, csvMonthIndex, delta);
    setCsvYear(next.year);
    setCsvMonthIndex(next.monthIndex);
  };

  const handleExportJson = () => {
    const backupPayload = buildJsonBackupPayload(data);
    const json = JSON.stringify(backupPayload, null, 2);
    triggerFileDownload(
      json,
      `hisaab-backup-${getTodayKey()}.json`,
      "application/json;charset=utf-8"
    );
    setNotice("JSON backup download ho gaya!");
  };

  const handleExportCsv = () => {
    const csv = buildMonthCsv(data, csvMonthKey);
    triggerFileDownload(csv, `hisaab-${csvMonthKey}.csv`, "text/csv;charset=utf-8");
    setNotice(`${getMonthLabel(csvYear, csvMonthIndex)} CSV download ho gaya!`);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    setNotice("");
    try {
      await onRefreshPlan();
      setNotice("Plan status check ho gaya. Agar abhi expire hai to WhatsApp karein.");
    } finally {
      setRefreshing(false);
    }
  };

  const handleLogout = async () => {
    const client = getSupabaseClient();
    setLoggingOut(true);
    try {
      if (client) {
        await client.auth.signOut();
      }
      onLoggedOut();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="min-h-dvh px-4 py-6 text-[var(--h-text)]">
      <div className="h-glass-surface h-animate-tab mx-auto max-w-md space-y-4 p-5">
        <div className="flex items-center gap-3">
          <div
            style={{
              backgroundColor: "var(--h-warn-soft)",
              borderColor: "var(--h-warn-border)",
              color: "var(--h-warn-text)",
            }}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border"
          >
            <Lock className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--h-warn-text)]">
              Plan Khatam
            </p>
            <h1 className="text-lg font-extrabold leading-snug text-[var(--h-text)]">
              Aapka plan khatam ho gaya hai. Sirf Rs 49/mahina mein chalu karein.
            </h1>
          </div>
        </div>

        <div className="h-subtle space-y-1 rounded-2xl border px-3.5 py-3 text-xs">
          <p className="text-[var(--h-muted)]">
            Account:{" "}
            <strong className="text-[var(--h-text)]">
              {email || "Not set"}
            </strong>
          </p>
          {planSummary.endAtIso && (
            <p className="text-[var(--h-muted)]">
              End Date:{" "}
              <strong className="text-[var(--h-text)]">
                {formatPlanDateDDMMYYYY(planSummary.endAtIso)}
              </strong>
            </p>
          )}
          <p className="pt-1 text-[11px] text-[var(--h-muted)]">
            Jab tak plan chalu nahi hota, aap naya data add ya edit nahi kar
            sakte — lekin apna backup kabhi bhi download kar sakte hain.
          </p>
        </div>

        <a
          href={whatsAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="h-accent-btn flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-sm font-extrabold transition active:scale-[0.98]"
        >
          <MessageCircle className="h-5 w-5" />
          WhatsApp pe Plan Chalu Karein (Rs 49/mahina)
        </a>

        <button
          type="button"
          disabled={refreshing}
          onClick={() => void handleRefresh()}
          className="h-subtle flex h-11 w-full items-center justify-center gap-2 rounded-2xl border text-xs font-bold text-[var(--h-text)] transition active:scale-[0.98] disabled:opacity-50"
        >
          <RefreshCw
            className={`h-4 w-4 text-[var(--h-accent-text)] ${
              refreshing ? "animate-spin" : ""
            }`}
          />
          {refreshing
            ? "Check ho raha hai..."
            : "Payment ke baad Status Refresh Karein"}
        </button>

        {/* Backup Download (allowed while locked) */}
        <div className="h-subtle space-y-3 rounded-2xl border p-3.5">
          <div>
            <p className="text-xs font-bold text-[var(--h-text)]">
              Apna Backup Download Karein
            </p>
            <p className="text-[11px] text-[var(--h-muted)]">
              Saara staff, haziri aur kharcha data Excel CSV ya JSON mein save
              karein
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportJson}
            className="h-subtle flex h-11 w-full items-center justify-center gap-2 rounded-xl border text-xs font-bold text-[var(--h-text)] transition active:scale-[0.98]"
          >
            <Download className="h-4 w-4 text-[var(--h-accent-text)]" />
            JSON Backup Download
          </button>

          <MonthNavigator
            year={csvYear}
            monthIndex={csvMonthIndex}
            onPrev={() => handleShiftCsvMonth(-1)}
            onNext={() => handleShiftCsvMonth(1)}
          />

          <button
            type="button"
            onClick={handleExportCsv}
            className="h-subtle flex h-11 w-full items-center justify-center gap-2 rounded-xl border text-xs font-bold text-[var(--h-text)] transition active:scale-[0.98]"
          >
            <FileSpreadsheet className="h-4 w-4 text-[var(--h-info-text)]" />
            {getMonthLabel(csvYear, csvMonthIndex)} CSV Download
          </button>
        </div>

        {notice && (
          <p className="h-accent-pill rounded-xl px-3 py-2 text-center text-xs font-semibold">
            {notice}
          </p>
        )}

        <button
          type="button"
          disabled={loggingOut}
          onClick={() => void handleLogout()}
          style={{
            backgroundColor: "var(--h-danger-soft)",
            borderColor: "var(--h-danger-border)",
            color: "var(--h-danger-text)",
          }}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl border text-xs font-bold transition active:scale-[0.98] disabled:opacity-50"
        >
          <LogOut className="h-4 w-4" />
          {loggingOut ? "Logging out..." : "Log Out"}
        </button>
      </div>
    </div>
  );
}
