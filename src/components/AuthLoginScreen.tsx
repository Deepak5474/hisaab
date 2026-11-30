"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Cloud,
  KeyRound,
  LogIn,
  Mail,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { AppLanguage } from "@/types/hisaab";

interface AuthLoginScreenProps {
  hasExistingData: boolean;
  language: AppLanguage;
  onSetLanguage: (lang: AppLanguage) => void;
}

export function AuthLoginScreen({
  hasExistingData,
  language,
  onSetLanguage,
}: AuthLoginScreenProps) {
  const isHindi = language === "hindi";
  const configured = isSupabaseConfigured();

  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const client = getSupabaseClient();
    if (!client) {
      setMsg({
        type: "error",
        text: isHindi
          ? "Supabase keys (.env.local) सेट नहीं हैं। पहले URL और Key डालें।"
          : "Supabase keys (.env.local) set nahi hain. Pehle URL aur Key add karein.",
      });
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setMsg({
        type: "error",
        text: isHindi ? "ईमेल एड्रेस डालें।" : "Email address daalein.",
      });
      return;
    }

    setBusy(true);
    setMsg(null);
    try {
      if (mode === "forgot") {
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

      if (mode === "signup") {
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
              ? "अकाउंट बन गया! कृपया अपना ईमेल कन्फ़र्म करें और फिर लॉग इन करें।"
              : "Account ban gaya! Email confirm karke Log In karein.",
          });
          setMode("login");
        }
        return;
      }

      const { error } = await client.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) {
        setMsg({ type: "error", text: error.message });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-dvh px-4 py-6 text-[var(--h-text)]">
      <div className="h-glass-surface h-animate-tab mx-auto max-w-md space-y-5 p-5">
        {/* Header & Language switch */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="h-accent-btn flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl">
              <Cloud className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[var(--h-text)]">
                Hisaab
              </h1>
              <p className="text-xs text-[var(--h-muted)]">
                {isHindi
                  ? "स्टाफ हाज़िरी, सैलरी और खर्चा ऐप"
                  : "Staff Attendance, Haziri & Salary"}
              </p>
            </div>
          </div>

          <div className="h-subtle flex items-center gap-1 rounded-xl border p-1">
            <button
              type="button"
              onClick={() => onSetLanguage("hinglish")}
              className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                language === "hinglish"
                  ? "h-accent-pill"
                  : "text-[var(--h-muted)]"
              }`}
            >
              Hinglish
            </button>
            <button
              type="button"
              onClick={() => onSetLanguage("hindi")}
              className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                language === "hindi"
                  ? "h-accent-pill"
                  : "text-[var(--h-muted)]"
              }`}
            >
              हिन्दी
            </button>
          </div>
        </div>

        {/* Plan promo banner */}
        <div className="h-accent-pill flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs font-semibold">
          <Sparkles className="h-4 w-4 shrink-0" />
          <span>
            {isHindi
              ? "नए अकाउंट पर 30 दिन का फ्री ट्रायल • उसके बाद सिर्फ़ ₹49/महीना"
              : "Naye account par 30-din Free Trial • Uske baad sirf Rs 49/mahina"}
          </span>
        </div>

        {/* Local data safe notice */}
        {hasExistingData && (
          <div
            style={{
              backgroundColor: "var(--h-info-soft)",
              borderColor: "var(--h-info-border)",
              color: "var(--h-info-text)",
            }}
            className="flex items-start gap-2 rounded-2xl border px-3.5 py-2.5 text-xs font-medium"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {isHindi
                ? "आपका पहले से सेव डेटा सुरक्षित है — लॉग इन या साइन अप करते ही आपके अकाउंट में जुड़ जाएगा।"
                : "Aapka phone ka purana data bilkul safe hai — Log In ya Sign Up karte hi account mein jud jayega."}
            </span>
          </div>
        )}

        {!configured && (
          <div
            style={{
              backgroundColor: "var(--h-warn-soft)",
              borderColor: "var(--h-warn-border)",
              color: "var(--h-warn-text)",
            }}
            className="rounded-2xl border px-3.5 py-2.5 text-xs font-semibold"
          >
            {isHindi
              ? "Supabase URL और Anon Key (.env.local) सेट नहीं हैं। लॉग इन चालू करने के लिए इन्हें जोड़ें।"
              : "Supabase URL aur Anon Key (.env.local) set nahi hain. Login ke liye keys add karein."}
          </div>
        )}

        {/* Tabs */}
        {mode !== "forgot" && (
          <div className="h-subtle grid grid-cols-2 gap-1.5 rounded-2xl border p-1.5">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setMsg(null);
              }}
              className={`flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition ${
                mode === "login"
                  ? "h-accent-btn"
                  : "text-[var(--h-muted)]"
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              {isHindi ? "लॉग इन" : "Log In"}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setMsg(null);
              }}
              className={`flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition ${
                mode === "signup"
                  ? "h-accent-btn"
                  : "text-[var(--h-muted)]"
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              {isHindi ? "नया अकाउंट (Sign Up)" : "Sign Up (Free Trial)"}
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="auth-email"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--h-text-2)]"
            >
              <Mail className="h-3.5 w-3.5 text-[var(--h-accent-text)]" />
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setMsg(null);
              }}
              placeholder="you@example.com"
              autoComplete="email"
              required
              className="h-input w-full rounded-xl px-3.5 py-3 text-sm font-medium focus:outline-none"
            />
          </div>

          {mode !== "forgot" && (
            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--h-text-2)]"
              >
                <KeyRound className="h-3.5 w-3.5 text-[var(--h-accent-text)]" />
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setMsg(null);
                }}
                placeholder="Min 6 characters"
                autoComplete={
                  mode === "signup" ? "new-password" : "current-password"
                }
                required
                className="h-input w-full rounded-xl px-3.5 py-3 text-sm font-medium focus:outline-none"
              />
            </div>
          )}

          {msg && (
            <div
              style={{
                backgroundColor:
                  msg.type === "error"
                    ? "var(--h-danger-soft)"
                    : "var(--h-accent-soft)",
                borderColor:
                  msg.type === "error"
                    ? "var(--h-danger-border)"
                    : "var(--h-accent-border)",
                color:
                  msg.type === "error"
                    ? "var(--h-danger-text)"
                    : "var(--h-accent-text)",
              }}
              className="rounded-xl border px-3.5 py-2.5 text-xs font-semibold"
            >
              {msg.text}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="h-accent-btn flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-sm font-extrabold transition active:scale-[0.98] disabled:opacity-50"
          >
            {busy
              ? isHindi
                ? "कृपया रुकें..."
                : "Please wait..."
              : mode === "forgot"
              ? isHindi
                ? "रीसेट लिंक भेजें"
                : "Reset Link Bhejein"
              : mode === "signup"
              ? isHindi
                ? "फ्री ट्रायल शुरू करें (30 दिन)"
                : "30-Din Free Trial Shuru Karein"
              : isHindi
              ? "लॉग इन करें"
              : "Log In Karein"}
          </button>

          <div className="text-center">
            {mode === "forgot" ? (
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setMsg(null);
                }}
                className="text-xs font-bold text-[var(--h-accent-text)]"
              >
                {isHindi ? "लॉग इन पर वापस जाएं" : "Log In par wapas jayein"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMode("forgot");
                  setMsg(null);
                }}
                className="text-xs font-semibold text-[var(--h-muted)] hover:text-[var(--h-text)]"
              >
                {isHindi ? "पासवर्ड भूल गए?" : "Password bhool gaye?"}
              </button>
            )}
          </div>
        </form>

        <div className="h-subtle flex items-center gap-2 rounded-xl border px-3 py-2.5 text-[11px] text-[var(--h-muted)]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--h-accent-text)]" />
          <span>
            {isHindi
              ? "लॉग इन के बाद आपका ऐप पिन और ऑफलाइन बैकअप पहले की तरह काम करेगा।"
              : "Login ke baad App PIN, Admin PIN aur offline mode pehle ki tarah kaam karega."}
          </span>
        </div>
      </div>
    </div>
  );
}
