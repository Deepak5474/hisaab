"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Ban,
  CalendarPlus,
  RefreshCw,
  Search,
  ShieldAlert,
} from "lucide-react";
import {
  computePlanSummary,
  expireSubscriptionAdmin,
  extendSubscriptionAdmin,
  fetchAllSubscriptionsAdmin,
  formatPlanDateDDMMYYYY,
} from "@/lib/subscription";
import { getSupabaseClient } from "@/lib/supabase";
import { AppLanguage, SubscriptionRecord } from "@/types/hisaab";

interface AdminSubscriptionsPanelProps {
  language: AppLanguage;
  onSelfSubscriptionUpdated: () => Promise<void>;
}

export function AdminSubscriptionsPanel({
  language,
  onSelfSubscriptionUpdated,
}: AdminSubscriptionsPanelProps) {
  const isHindi = language === "hindi";
  const [rows, setRows] = useState<SubscriptionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadRows = useCallback(async () => {
    const client = getSupabaseClient();
    if (!client) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const res = await fetchAllSubscriptionsAdmin(client);
    if (res.error) {
      setFeedback({ type: "error", text: res.error });
    } else {
      setRows(res.rows);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadRows();
  }, [loadRows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      (row.email || row.user_id).toLowerCase().includes(q)
    );
  }, [rows, search]);

  const counts = useMemo(() => {
    let active = 0;
    let trial = 0;
    let expired = 0;
    for (const row of rows) {
      const summary = computePlanSummary(row, row.email);
      if (summary.state === "active") active += 1;
      else if (summary.state === "trial") trial += 1;
      else expired += 1;
    }
    return { total: rows.length, active, trial, expired };
  }, [rows]);

  const handleExtend30 = async (row: SubscriptionRecord) => {
    const client = getSupabaseClient();
    if (!client) return;
    setBusyUserId(row.user_id);
    setFeedback(null);
    try {
      const res = await extendSubscriptionAdmin(client, row, 30);
      if (res.error || !res.row) {
        setFeedback({
          type: "error",
          text: res.error || "Update fail ho gaya.",
        });
      } else {
        const updatedRow = res.row;
        setRows((prev) =>
          prev.map((item) =>
            item.user_id === updatedRow.user_id ? updatedRow : item
          )
        );
        setFeedback({
          type: "success",
          text: `${updatedRow.email || "User"} ko +30 din active kar diya gaya.`,
        });
        await onSelfSubscriptionUpdated();
      }
    } finally {
      setBusyUserId(null);
    }
  };

  const handleExpire = async (row: SubscriptionRecord) => {
    const client = getSupabaseClient();
    if (!client) return;
    setBusyUserId(row.user_id);
    setFeedback(null);
    try {
      const res = await expireSubscriptionAdmin(client, row.user_id);
      if (res.error || !res.row) {
        setFeedback({
          type: "error",
          text: res.error || "Update fail ho gaya.",
        });
      } else {
        const updatedRow = res.row;
        setRows((prev) =>
          prev.map((item) =>
            item.user_id === updatedRow.user_id ? updatedRow : item
          )
        );
        setFeedback({
          type: "success",
          text: `${updatedRow.email || "User"} ka plan band (expired) kar diya gaya.`,
        });
        await onSelfSubscriptionUpdated();
      }
    } finally {
      setBusyUserId(null);
    }
  };

  return (
    <div className="h-glass-surface space-y-3 p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-[var(--h-text)]">
            <ShieldAlert className="h-4 w-4 text-[var(--h-accent-text)]" />
            {isHindi ? "एडमिन पैनल — यूज़र प्लान्स" : "Admin Panel — User Plans"}
          </h3>
          <p className="text-xs text-[var(--h-muted)]">
            {isHindi
              ? "सभी यूज़र्स के प्लान देखें, +30 दिन बढ़ाएं या बंद करें"
              : "Saare users dekhein, +30 din badhayein ya band karein"}
          </p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => void loadRows()}
          aria-label="Refresh users"
          className="h-subtle flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-[var(--h-text)] transition active:scale-95 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Quick counts */}
      <div className="grid grid-cols-4 gap-1.5 text-center">
        <div className="h-subtle rounded-xl border p-2">
          <p className="text-sm font-extrabold text-[var(--h-text)]">
            {counts.total}
          </p>
          <p className="text-[10px] text-[var(--h-muted)]">Total</p>
        </div>
        <div className="h-subtle rounded-xl border p-2">
          <p className="text-sm font-extrabold text-[var(--h-accent-text)]">
            {counts.active}
          </p>
          <p className="text-[10px] text-[var(--h-muted)]">Active</p>
        </div>
        <div className="h-subtle rounded-xl border p-2">
          <p className="text-sm font-extrabold text-[var(--h-info-text)]">
            {counts.trial}
          </p>
          <p className="text-[10px] text-[var(--h-muted)]">Trial</p>
        </div>
        <div className="h-subtle rounded-xl border p-2">
          <p className="text-sm font-extrabold text-[var(--h-danger-text)]">
            {counts.expired}
          </p>
          <p className="text-[10px] text-[var(--h-muted)]">Expired</p>
        </div>
      </div>

      {/* Email search box */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--h-muted)]" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Email se search karein..."
          className="h-input w-full rounded-xl py-2.5 pl-9 pr-3 text-xs font-medium focus:outline-none"
        />
      </div>

      {feedback && (
        <div
          style={{
            backgroundColor:
              feedback.type === "error"
                ? "var(--h-danger-soft)"
                : "var(--h-accent-soft)",
            borderColor:
              feedback.type === "error"
                ? "var(--h-danger-border)"
                : "var(--h-accent-border)",
            color:
              feedback.type === "error"
                ? "var(--h-danger-text)"
                : "var(--h-accent-text)",
          }}
          className="rounded-xl border px-3 py-2 text-xs font-semibold"
        >
          {feedback.text}
        </div>
      )}

      {loading ? (
        <p className="h-subtle rounded-xl border px-3 py-4 text-center text-xs text-[var(--h-muted)]">
          Users load ho rahe hain...
        </p>
      ) : filteredRows.length === 0 ? (
        <p className="h-subtle rounded-xl border border-dashed px-3 py-4 text-center text-xs text-[var(--h-muted)]">
          Koi user nahi mila.
        </p>
      ) : (
        <div className="max-h-96 space-y-2 overflow-y-auto pr-0.5">
          {filteredRows.map((row) => {
            const summary = computePlanSummary(row, row.email);
            const isBusy = busyUserId === row.user_id;

            const badgeStyle =
              summary.state === "active"
                ? undefined
                : summary.state === "trial"
                ? {
                    backgroundColor: "var(--h-info-soft)",
                    borderColor: "var(--h-info-border)",
                    color: "var(--h-info-text)",
                  }
                : {
                    backgroundColor: "var(--h-danger-soft)",
                    borderColor: "var(--h-danger-border)",
                    color: "var(--h-danger-text)",
                  };

            return (
              <div
                key={row.user_id}
                className="h-subtle space-y-2 rounded-xl border p-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-bold text-[var(--h-text)]">
                      {row.email || row.user_id}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--h-muted)]">
                      End Date: {formatPlanDateDDMMYYYY(summary.endAtIso)}
                      {summary.state !== "expired"
                        ? ` (${summary.daysLeft} din baaki)`
                        : ""}
                    </p>
                  </div>

                  <span
                    style={badgeStyle}
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                      summary.state === "active" ? "h-accent-pill" : ""
                    }`}
                  >
                    {summary.state}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleExtend30(row)}
                    className="h-accent-btn flex h-9 items-center justify-center gap-1 rounded-xl text-[11px] font-extrabold transition active:scale-95 disabled:opacity-50"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    +30 din
                  </button>
                  <button
                    type="button"
                    disabled={isBusy || row.status === "expired"}
                    onClick={() => void handleExpire(row)}
                    style={{
                      backgroundColor: "var(--h-danger-soft)",
                      borderColor: "var(--h-danger-border)",
                      color: "var(--h-danger-text)",
                    }}
                    className="flex h-9 items-center justify-center gap-1 rounded-xl border text-[11px] font-bold transition active:scale-95 disabled:opacity-50"
                  >
                    <Ban className="h-3.5 w-3.5" />
                    Band karein
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
