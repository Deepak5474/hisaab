import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  PlanSummary,
  SubscriptionRecord,
  SubscriptionStatus,
} from "../types/hisaab";

export const ADMIN_EMAIL = "deepakkkumarpradhan93@gmail.com";
export const WHATSAPP_RENEW_PHONE = "918658137967";
export const SUBSCRIPTION_CACHE_KEY = "hisaab_subscription_cache_v1";
export const LAST_AUTH_USER_KEY = "hisaab_last_auth_user_v1";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const THREE_DAYS_MS = 3 * MS_PER_DAY;

export interface CachedSubscriptionEntry {
  record: SubscriptionRecord;
  cachedAt: string;
}

export interface CachedAuthUser {
  id: string;
  email: string | null;
}

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === ADMIN_EMAIL;
}

export function loadCachedAuthUser(): CachedAuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LAST_AUTH_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedAuthUser>;
    if (!parsed || typeof parsed.id !== "string" || !parsed.id) return null;
    return {
      id: parsed.id,
      email: typeof parsed.email === "string" ? parsed.email : null,
    };
  } catch {
    return null;
  }
}

export function saveCachedAuthUser(user: CachedAuthUser): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LAST_AUTH_USER_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearCachedAuthUser(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LAST_AUTH_USER_KEY);
  } catch {
    // Ignore storage errors
  }
}

function normalizeStatus(raw: unknown): SubscriptionStatus {
  if (raw === "active" || raw === "expired" || raw === "trial") {
    return raw;
  }
  return "trial";
}

function sanitizeSubscriptionRow(raw: unknown): SubscriptionRecord | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.user_id !== "string" || !r.user_id) return null;
  return {
    user_id: r.user_id,
    email: typeof r.email === "string" ? r.email : null,
    status: normalizeStatus(r.status),
    trial_ends_at:
      typeof r.trial_ends_at === "string" ? r.trial_ends_at : null,
    paid_until: typeof r.paid_until === "string" ? r.paid_until : null,
    updated_at: typeof r.updated_at === "string" ? r.updated_at : null,
  };
}

export function loadCachedSubscription(
  userId: string
): SubscriptionRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SUBSCRIPTION_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedSubscriptionEntry>;
    const clean = sanitizeSubscriptionRow(parsed?.record);
    if (!clean || clean.user_id !== userId) return null;
    return clean;
  } catch {
    return null;
  }
}

export function saveCachedSubscription(record: SubscriptionRecord): void {
  if (typeof window === "undefined") return;
  try {
    const entry: CachedSubscriptionEntry = {
      record,
      cachedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(SUBSCRIPTION_CACHE_KEY, JSON.stringify(entry));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearCachedSubscription(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SUBSCRIPTION_CACHE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function parseMs(iso?: string | null): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

export function getEffectiveEndIso(
  record: SubscriptionRecord | null
): string | null {
  if (!record) return null;
  const paidMs = parseMs(record.paid_until);
  const trialMs = parseMs(record.trial_ends_at);
  if (record.status === "active") {
    if (paidMs > 0) return record.paid_until;
    return trialMs > 0 ? record.trial_ends_at : null;
  }
  if (paidMs > trialMs && paidMs > 0) {
    return record.paid_until;
  }
  return trialMs > 0 ? record.trial_ends_at : record.paid_until;
}

export function computePlanSummary(
  record: SubscriptionRecord | null,
  email?: string | null,
  fromCache = false,
  nowMs = Date.now()
): PlanSummary {
  const isAdmin = isAdminEmail(email ?? record?.email);

  if (!record) {
    return {
      state: isAdmin ? "active" : "trial",
      endAtIso: null,
      daysLeft: isAdmin ? 30 : 0,
      isExpiringSoon: false,
      isAdmin,
      fromCache,
    };
  }

  const endAtIso = getEffectiveEndIso(record);
  const endMs = parseMs(endAtIso);

  if (record.status === "expired" || endMs <= nowMs) {
    return {
      state: "expired",
      endAtIso,
      daysLeft: 0,
      isExpiringSoon: false,
      isAdmin,
      fromCache,
    };
  }

  const remainingMs = endMs - nowMs;
  const daysLeft = Math.max(1, Math.ceil(remainingMs / MS_PER_DAY));
  const paidMs = parseMs(record.paid_until);
  const effectiveState: SubscriptionStatus =
    record.status === "active" || (paidMs > nowMs && paidMs >= parseMs(record.trial_ends_at))
      ? "active"
      : "trial";

  return {
    state: effectiveState,
    endAtIso,
    daysLeft,
    isExpiringSoon: remainingMs <= THREE_DAYS_MS,
    isAdmin,
    fromCache,
  };
}

export function formatPlanDateDDMMYYYY(iso?: string | null): string {
  if (!iso) return "--/--/----";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "--/--/----";
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function formatPlanStatusText(summary: PlanSummary): string {
  if (summary.state === "expired") {
    return "Plan khatam";
  }
  if (summary.state === "active") {
    return `Plan chalu – ${formatPlanDateDDMMYYYY(summary.endAtIso)} tak`;
  }
  return `Free Trial – ${summary.daysLeft} din baaki`;
}

export function buildRenewWhatsAppUrl(email?: string | null): string {
  const userEmail = email?.trim() || "not-set";
  const text = `Namaste! Mera Hisaab plan khatam ho gaya hai (ya khatam hone wala hai). Kripya Rs 49/mahina plan renew karein. Mera account email: ${userEmail}`;
  return `https://wa.me/${WHATSAPP_RENEW_PHONE}?text=${encodeURIComponent(text)}`;
}

export async function fetchOwnSubscription(
  client: SupabaseClient,
  userId: string
): Promise<{
  record: SubscriptionRecord | null;
  offline: boolean;
  error: string | null;
}> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { record: null, offline: true, error: null };
  }
  try {
    const { data, error } = await client
      .from("subscriptions")
      .select("user_id, email, status, trial_ends_at, paid_until, updated_at")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      return { record: null, offline: true, error: error.message };
    }

    const clean = sanitizeSubscriptionRow(data);
    if (clean) {
      saveCachedSubscription(clean);
    }
    return { record: clean, offline: false, error: null };
  } catch (err) {
    return {
      record: null,
      offline: true,
      error: err instanceof Error ? err.message : "Network error",
    };
  }
}

export async function fetchAllSubscriptionsAdmin(
  client: SupabaseClient
): Promise<{ rows: SubscriptionRecord[]; error: string | null }> {
  try {
    const { data, error } = await client
      .from("subscriptions")
      .select("user_id, email, status, trial_ends_at, paid_until, updated_at")
      .order("updated_at", { ascending: false });

    if (error) {
      return { rows: [], error: error.message };
    }

    const rows = Array.isArray(data)
      ? data
          .map((item) => sanitizeSubscriptionRow(item))
          .filter((item): item is SubscriptionRecord => Boolean(item))
      : [];

    return { rows, error: null };
  } catch (err) {
    return {
      rows: [],
      error: err instanceof Error ? err.message : "Network error",
    };
  }
}

export async function extendSubscriptionAdmin(
  client: SupabaseClient,
  row: SubscriptionRecord,
  days = 30
): Promise<{ row: SubscriptionRecord | null; error: string | null }> {
  try {
    const nowMs = Date.now();
    const currentEndMs =
      row.status === "expired"
        ? 0
        : Math.max(parseMs(row.paid_until), parseMs(row.trial_ends_at));
    const baseMs = Math.max(nowMs, currentEndMs);
    const nextPaidUntil = new Date(baseMs + days * MS_PER_DAY).toISOString();
    const nowIso = new Date().toISOString();

    const { data, error } = await client
      .from("subscriptions")
      .update({
        status: "active",
        paid_until: nextPaidUntil,
        updated_at: nowIso,
      })
      .eq("user_id", row.user_id)
      .select("user_id, email, status, trial_ends_at, paid_until, updated_at")
      .single();

    if (error) {
      return { row: null, error: error.message };
    }

    return { row: sanitizeSubscriptionRow(data), error: null };
  } catch (err) {
    return {
      row: null,
      error: err instanceof Error ? err.message : "Update failed",
    };
  }
}

export async function expireSubscriptionAdmin(
  client: SupabaseClient,
  userId: string
): Promise<{ row: SubscriptionRecord | null; error: string | null }> {
  try {
    const nowIso = new Date().toISOString();
    const { data, error } = await client
      .from("subscriptions")
      .update({
        status: "expired",
        updated_at: nowIso,
      })
      .eq("user_id", userId)
      .select("user_id, email, status, trial_ends_at, paid_until, updated_at")
      .single();

    if (error) {
      return { row: null, error: error.message };
    }

    return { row: sanitizeSubscriptionRow(data), error: null };
  } catch (err) {
    return {
      row: null,
      error: err instanceof Error ? err.message : "Update failed",
    };
  }
}
