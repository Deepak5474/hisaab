import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { sanitizeHisaabData, saveHisaabData } from "@/lib/storage";
import { HisaabData, SyncStatus } from "@/types/hisaab";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

let cachedClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return false;
  return (
    (SUPABASE_URL.startsWith("https://") ||
      SUPABASE_URL.startsWith("http://")) &&
    SUPABASE_ANON_KEY.length > 10
  );
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return cachedClient;
}

interface AppDataRow {
  user_id: string;
  data: unknown;
  updated_at: string | null;
}

export async function pushCloudAppData(
  client: SupabaseClient,
  userId: string,
  data: HisaabData
): Promise<boolean> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return false;
  }

  const timestamp =
    data.updatedAt && !Number.isNaN(Date.parse(data.updatedAt))
      ? data.updatedAt
      : new Date().toISOString();

  const payload: HisaabData = {
    ...data,
    updatedAt: timestamp,
  };

  const { error } = await client.from("app_data").upsert(
    {
      user_id: userId,
      data: payload,
      updated_at: timestamp,
    },
    { onConflict: "user_id" }
  );

  return !error;
}

export interface SyncResult {
  status: SyncStatus;
  data: HisaabData;
  source: "pulled" | "pushed" | "equal" | "offline";
}

function toMs(iso?: string | null): number {
  if (!iso) return 0;
  const parsed = Date.parse(iso);
  return Number.isFinite(parsed) ? parsed : 0;
}

export async function syncWithSupabase(
  client: SupabaseClient,
  userId: string,
  localData: HisaabData
): Promise<SyncResult> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { status: "offline", data: localData, source: "offline" };
  }

  try {
    const { data: row, error } = await client
      .from("app_data")
      .select("user_id, data, updated_at")
      .eq("user_id", userId)
      .maybeSingle<AppDataRow>();

    if (error) {
      return { status: "offline", data: localData, source: "offline" };
    }

    const localMs = toMs(localData.updatedAt);

    if (!row || !row.data) {
      const pushed = await pushCloudAppData(client, userId, localData);
      return {
        status: pushed ? "synced" : "offline",
        data: localData,
        source: pushed ? "pushed" : "offline",
      };
    }

    const remoteClean = sanitizeHisaabData(row.data);
    const remoteIso = row.updated_at || remoteClean.updatedAt;
    const remoteMs = Math.max(toMs(row.updated_at), toMs(remoteClean.updatedAt));

    if (remoteMs > localMs) {
      const merged: HisaabData = {
        ...remoteClean,
        updatedAt: remoteIso || remoteClean.updatedAt,
      };
      saveHisaabData(merged);
      return { status: "synced", data: merged, source: "pulled" };
    }

    if (localMs > remoteMs) {
      const pushed = await pushCloudAppData(client, userId, localData);
      return {
        status: pushed ? "synced" : "offline",
        data: localData,
        source: pushed ? "pushed" : "offline",
      };
    }

    return { status: "synced", data: localData, source: "equal" };
  } catch {
    return { status: "offline", data: localData, source: "offline" };
  }
}
