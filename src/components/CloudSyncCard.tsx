"use client";

import { useState } from "react";
import {
  Cloud,
  CloudOff,
  LogOut,
  Mail,
  RefreshCw,
} from "lucide-react";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { AppLanguage, SyncStatus } from "@/types/hisaab";

export interface CloudUserInfo {
  id: string;
  email?: string | null;
}

interface CloudSyncCardProps {
  user: CloudUserInfo | null;
  syncStatus: SyncStatus;
  isPasswordRecovery: boolean;
  language: AppLanguage;
  onSyncNow: () => Promise<void>;
  onClearPasswordRecovery: () => void;
  onLoggedOut?: () => void;
}

export function CloudSyncCard({
  user,
  syncStatus,
  isPasswordRecovery,
  language,
  onSyncNow,
  onClearPasswordRecovery,
  onLoggedOut,
}: CloudSyncCardProps) {
  const isHindi = language === "hindi";
  const configured = isSupabaseConfigured();

  const [authMode, setAuthMode] = useState<"login" | "signup" | "forgot">(
    "login"
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const client = getSupabaseClient();
    if (!client) return;

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setMsg({
        type: "error",
        text: isHindi ? "ईमेल डालें।" : "Email address daalein.",
      });
      return;
    }

    setBusy(true);
    setMsg(null);
    try {
      if (authMode === "forgot") {
        const { error } = await client.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo:
            typeof window !== "undefined" ? window.location.origin : undefined,
        });
        if (error) {
          setMsg({ type: "error", text: error.message });
        } else {
          setMsg({
            type: "success",
            text: isHindi
              ? "पासवर्ड रीसेट लिंक ईमेल पर भेज दिया गया है।"
              : "Password reset link email par bhej diya gaya hai.",
          });
        }
        return;
      }

      if (password.length < 6) {
        setMsg({
          type: "error",
          text: isHindi
            ? "पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।"
            : "Password kam se kam 6 characters ka hona chahiye.",
        });
        return;
      }

      if (authMode === "signup") {
        const { data, error } = await client.auth.signUp({
          email: cleanEmail,
          password,
        });
        if (error) {
          setMsg({ type: "error", text: error.message });
        } else if (!data.session) {
          setMsg({
            type: "success",
            text: isHindi
              ? "अकाउंट बन गया! कृपया अपना ईमेल कन्फ़र्म करें और लॉग इन करें।"
              : "Account ban gaya! Apna email confirm karke Log In karein.",
          });
          setAuthMode("login");
        } else {
          setMsg({
            type: "success",
            text: isHindi
              ? "साइन अप और सिंक सफल!"
              : "Sign up aur sync ho gaya!",
          });
        }
        return;
      }

      const { error } = await client.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) {
        setMsg({ type: "error", text: error.message });
      } else {
        setPassword("");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSetNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const client = getSupabaseClient();
    if (!client) return;
    if (newPassword.length < 6) {
      setMsg({
        type: "error",
        text: isHindi
          ? "नया पासवर्ड कम से कम 6 अक्षरों का रखें।"
          : "Naya password kam se kam 6 characters ka rakhein.",
      });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const { error } = await client.auth.updateUser({ password: newPassword });
      if (error) {
        setMsg({ type: "error", text: error.message });
      } else {
        setNewPassword("");
        onClearPasswordRecovery();
        setMsg({
          type: "success",
          text: isHindi
            ? "नया पासवर्ड सेव हो गया!"
            : "Naya password save ho gaya!",
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    const client = getSupabaseClient();
    setBusy(true);
    setMsg(null);
    try {
      if (client) {
        await client.auth.signOut();
      }
      onLoggedOut?.();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="h-glass-surface space-y-3 p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-[var(--h-text)]">
            {configured ? (
              <Cloud className="h-4 w-4 text-[var(--h-accent-text)]" />
            ) : (
              <CloudOff className="h-4 w-4 text-[var(--h-muted)]" />
            )}
            {isHindi ? "क्लाउड सिंक (Supabase)" : "Cloud Sync (Supabase)"}
          </h3>
          <p className="text-xs text-[var(--h-muted)]">
            {configured
              ? isHindi
                ? "दूसरे फ़ोन पर डेटा सुरक्षित रखने के लिए लॉग इन करें"
                : "Apne data ka cloud backup aur doosre phone par sync ke liye"
              : isHindi
              ? "Supabase env सेट नहीं है — ऐप 100% ऑफलाइन चल रहा है"
              : "Supabase env set nahi hai — app 100% offline chal raha hai"}
          </p>
        </div>

        {user && (
          <span
            style={
              syncStatus === "synced"
                ? undefined
                : syncStatus === "syncing"
                ? {
                    backgroundColor: "var(--h-info-soft)",
                    borderColor: "var(--h-info-border)",
                    color: "var(--h-info-text)",
                  }
                : {
                    backgroundColor: "var(--h-warn-soft)",
                    borderColor: "var(--h-warn-border)",
                    color: "var(--h-warn-text)",
                  }
            }
            className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
              syncStatus === "synced" ? "h-accent-pill" : ""
            }`}
          >
            {syncStatus === "synced"
              ? isHindi
                ? "सिंक हो गया"
                : "Synced"
              : syncStatus === "syncing"
              ? isHindi
                ? "सिंक हो रहा..."
                : "Syncing"
              : isHindi
              ? "ऑफलाइन"
              : "Offline"}
          </span>
        )}
      </div>

      {!configured ? null : isPasswordRecovery ? (
        <form onSubmit={handleSetNewPassword} className="space-y-2.5">
          <p className="text-xs font-semibold text-[var(--h-accent-text)]">
            {isHindi ? "नया पासवर्ड सेट करें" : "Naya Password Set Karein"}
          </p>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder={isHindi ? "नया पासवर्ड (min 6)" : "Naya password (min 6)"}
            className="h-input w-full rounded-xl px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={busy}
            className="h-accent-btn flex h-11 w-full items-center justify-center rounded-xl text-sm font-extrabold disabled:opacity-50"
          >
            {isHindi ? "पासवर्ड सेव करें" : "Password Save Karein"}
          </button>
        </form>
      ) : user ? (
        <div className="space-y-2.5">
          <div className="h-subtle flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs">
            <Mail className="h-4 w-4 shrink-0 text-[var(--h-accent-text)]" />
            <span className="truncate font-semibold text-[var(--h-text)]">
              {user.email}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={busy || syncStatus === "syncing"}
              onClick={() => void onSyncNow()}
              className="h-subtle flex h-11 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold text-[var(--h-text)] transition active:scale-95 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-[var(--h-accent-text)] ${
                  syncStatus === "syncing" ? "animate-spin" : ""
                }`}
              />
              {isHindi ? "अभी सिंक करें" : "Sync Now"}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => void handleLogout()}
              style={{
                backgroundColor: "var(--h-danger-soft)",
                borderColor: "var(--h-danger-border)",
                color: "var(--h-danger-text)",
              }}
              className="flex h-11 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition active:scale-95 disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              {isHindi ? "लॉग आउट" : "Log Out"}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleAuthSubmit} className="space-y-2.5">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                setAuthMode("login");
                setMsg(null);
              }}
              className={`h-9 rounded-xl border text-xs font-bold ${
                authMode === "login"
                  ? "h-accent-pill"
                  : "h-subtle text-[var(--h-muted)]"
              }`}
            >
              {isHindi ? "लॉग इन" : "Log In"}
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("signup");
                setMsg(null);
              }}
              className={`h-9 rounded-xl border text-xs font-bold ${
                authMode === "signup"
                  ? "h-accent-pill"
                  : "h-subtle text-[var(--h-muted)]"
              }`}
            >
              {isHindi ? "साइन अप" : "Sign Up"}
            </button>
          </div>

          <input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setMsg(null);
            }}
            placeholder="Email address"
            required
            className="h-input w-full rounded-xl px-3.5 py-2.5 text-sm focus:outline-none"
          />

          {authMode !== "forgot" && (
            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setMsg(null);
              }}
              placeholder="Password (min 6 characters)"
              required
              className="h-input w-full rounded-xl px-3.5 py-2.5 text-sm focus:outline-none"
            />
          )}

          <button
            type="submit"
            disabled={busy}
            className="h-accent-btn flex h-11 w-full items-center justify-center rounded-xl text-sm font-extrabold transition active:scale-95 disabled:opacity-50"
          >
            {busy
              ? "..."
              : authMode === "login"
              ? isHindi
                ? "लॉग इन करें"
                : "Log In Karein"
              : authMode === "signup"
              ? isHindi
                ? "नया अकाउंट बनाएं"
                : "Account Banayein"
              : isHindi
              ? "रीसेट लिंक भेजें"
              : "Reset Link Bhejein"}
          </button>

          <button
            type="button"
            onClick={() => {
              setAuthMode(authMode === "forgot" ? "login" : "forgot");
              setMsg(null);
            }}
            className="block w-full text-center text-xs font-semibold text-[var(--h-accent-text)]"
          >
            {authMode === "forgot"
              ? isHindi
                ? "लॉग इन पर वापस जाएं"
                : "Log In par wapas jao"
              : isHindi
              ? "पासवर्ड भूल गए?"
              : "Password bhool gaye?"}
          </button>
        </form>
      )}

      {msg && (
        <p
          style={
            msg.type === "success"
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
          className="rounded-xl border px-3 py-2 text-xs font-semibold"
        >
          {msg.text}
        </p>
      )}
    </div>
  );
}
