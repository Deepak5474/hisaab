"use client";

import { useState } from "react";
import { Check, Cloud, Copy, KeyRound, ShieldCheck } from "lucide-react";
import {
  formatRecoveryCode,
  generateRecoveryCode,
  generateSaltHex,
  hashSecret,
} from "@/lib/crypto";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { SecurityConfig } from "@/types/hisaab";

interface PinSetupScreenProps {
  hasExistingData: boolean;
  onComplete: (security: SecurityConfig) => void;
}

function isFourDigitPin(val: string): boolean {
  return /^\d{4}$/.test(val);
}

export function PinSetupScreen({
  hasExistingData,
  onComplete,
}: PinSetupScreenProps) {
  const [step, setStep] = useState<"form" | "recovery">("form");
  const [ownerName, setOwnerName] = useState("");
  const [appPin, setAppPin] = useState("");
  const [appPinConfirm, setAppPinConfirm] = useState("");
  const [adminPin, setAdminPin] = useState("");
  const [adminPinConfirm, setAdminPinConfirm] = useState("");
  const [error, setError] = useState("");
  const [isHashing, setIsHashing] = useState(false);

  const [pendingSecurity, setPendingSecurity] = useState<SecurityConfig | null>(
    null
  );
  const [recoveryCodePlain, setRecoveryCodePlain] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);
  const [copied, setCopied] = useState(false);

  // Optional cloud restore login on a new device
  const [showCloudLogin, setShowCloudLogin] = useState(false);
  const [cloudEmail, setCloudEmail] = useState("");
  const [cloudPassword, setCloudPassword] = useState("");
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudMsg, setCloudMsg] = useState("");
  const supabaseReady = isSupabaseConfigured();

  const handleCloudSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const client = getSupabaseClient();
    if (!client) return;
    setCloudBusy(true);
    setCloudMsg("");
    try {
      const { error } = await client.auth.signInWithPassword({
        email: cloudEmail.trim(),
        password: cloudPassword,
      });
      if (error) {
        setCloudMsg(error.message);
      } else {
        setCloudPassword("");
        setCloudMsg("Logged in! Syncing data...");
      }
    } finally {
      setCloudBusy(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = ownerName.trim();
    if (!trimmedName) {
      setError("Owner ka naam daalein.");
      return;
    }
    if (!isFourDigitPin(appPin)) {
      setError("App PIN exact 4 digits ka hona chahiye.");
      return;
    }
    if (appPin !== appPinConfirm) {
      setError("Dono App PIN match nahi hue.");
      return;
    }
    if (!isFourDigitPin(adminPin)) {
      setError("Admin PIN exact 4 digits ka hona chahiye.");
      return;
    }
    if (adminPin !== adminPinConfirm) {
      setError("Dono Admin PIN match nahi hue.");
      return;
    }
    if (adminPin === appPin) {
      setError("Admin PIN aur App PIN alag-alag hone chahiye.");
      return;
    }

    setError("");
    setIsHashing(true);
    try {
      const appSalt = generateSaltHex();
      const adminSalt = generateSaltHex();
      const recoveryPlain = generateRecoveryCode();
      const recoverySalt = generateSaltHex();

      const [appPinHash, adminPinHash, recoveryCodeHash] = await Promise.all([
        hashSecret(appPin, appSalt),
        hashSecret(adminPin, adminSalt),
        hashSecret(recoveryPlain, recoverySalt),
      ]);

      const now = new Date().toISOString();
      const config: SecurityConfig = {
        ownerName: trimmedName,
        appPinHash,
        appPinSalt: appSalt,
        adminPinHash,
        adminPinSalt: adminSalt,
        recoveryCodeHash,
        recoveryCodeSalt: recoverySalt,
        createdAt: now,
        updatedAt: now,
      };

      setAppPin("");
      setAppPinConfirm("");
      setAdminPin("");
      setAdminPinConfirm("");

      setPendingSecurity(config);
      setRecoveryCodePlain(recoveryPlain);
      setStep("recovery");
    } catch {
      setError("PIN setup karne mein error aaya. Dobara try karein.");
    } finally {
      setIsHashing(false);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(formatRecoveryCode(recoveryCodePlain));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleFinish = () => {
    if (!pendingSecurity || !acknowledged) return;
    setRecoveryCodePlain("");
    onComplete(pendingSecurity);
  };

  return (
    <div className="min-h-dvh px-4 py-6 text-[var(--h-text)]">
      <div className="h-glass-surface h-animate-tab mx-auto max-w-md p-5">
        <div className="mb-5 flex items-center gap-3">
          <div className="h-accent-btn flex h-11 w-11 items-center justify-center rounded-2xl">
            {step === "form" ? (
              <ShieldCheck className="h-6 w-6" />
            ) : (
              <KeyRound className="h-6 w-6" />
            )}
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-[var(--h-text)]">
              {step === "form"
                ? "Hisaab Security Setup"
                : "Apna Recovery Code Likhein"}
            </h1>
            <p className="text-xs text-[var(--h-muted)]">
              {step === "form"
                ? "App aur Admin lock set karein (100% offline)"
                : "PIN bhoolne par sirf isi code se reset hoga"}
            </p>
          </div>
        </div>

        {hasExistingData && step === "form" && (
          <div className="h-accent-pill mb-4 rounded-2xl px-3.5 py-2.5 text-xs font-medium">
            Aapka purana staff, attendance aur kharcha data bilkul safe hai.
            Setup ke baad wahi milega.
          </div>
        )}

        {step === "form" ? (
          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="setup-owner-name"
                className="mb-1.5 block text-xs font-semibold text-[var(--h-text-2)]"
              >
                Owner Name *
              </label>
              <input
                id="setup-owner-name"
                type="text"
                value={ownerName}
                onChange={(e) => {
                  setOwnerName(e.target.value);
                  setError("");
                }}
                placeholder="Jaise: Deepak Pradhan"
                maxLength={60}
                autoFocus
                className="h-input w-full rounded-xl px-3.5 py-3 text-sm font-semibold focus:outline-none"
              />
            </div>

            <div className="h-subtle space-y-3 rounded-2xl border p-3.5">
              <div>
                <p className="text-xs font-bold text-[var(--h-accent-text)]">
                  1. App PIN (4 digits)
                </p>
                <p className="text-[11px] text-[var(--h-muted)]">
                  App kholne aur aaj ki attendance ke liye
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="setup-app-pin"
                    className="mb-1 block text-[11px] font-semibold text-[var(--h-text-2)]"
                  >
                    App PIN
                  </label>
                  <input
                    id="setup-app-pin"
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={appPin}
                    onChange={(e) => {
                      setAppPin(e.target.value.replace(/\D/g, "").slice(0, 4));
                      setError("");
                    }}
                    placeholder="••••"
                    className="h-input w-full rounded-xl px-3 py-2.5 text-center text-lg font-extrabold tracking-[0.4em]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="setup-app-pin-confirm"
                    className="mb-1 block text-[11px] font-semibold text-[var(--h-text-2)]"
                  >
                    Dobara Daalein
                  </label>
                  <input
                    id="setup-app-pin-confirm"
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={appPinConfirm}
                    onChange={(e) => {
                      setAppPinConfirm(
                        e.target.value.replace(/\D/g, "").slice(0, 4)
                      );
                      setError("");
                    }}
                    placeholder="••••"
                    className="h-input w-full rounded-xl px-3 py-2.5 text-center text-lg font-extrabold tracking-[0.4em]"
                  />
                </div>
              </div>
            </div>

            <div
              style={{
                backgroundColor: "var(--h-warn-soft)",
                borderColor: "var(--h-warn-border)",
              }}
              className="space-y-3 rounded-2xl border p-3.5"
            >
              <div>
                <p className="text-xs font-bold text-[var(--h-warn-text)]">
                  2. Admin PIN (Alag 4 digits)
                </p>
                <p className="text-[11px] text-[var(--h-muted)]">
                  Past date edit, delete, import aur Clear All ke liye (App PIN
                  se alag hona zaroori hai)
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="setup-admin-pin"
                    className="mb-1 block text-[11px] font-semibold text-[var(--h-text-2)]"
                  >
                    Admin PIN
                  </label>
                  <input
                    id="setup-admin-pin"
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={adminPin}
                    onChange={(e) => {
                      setAdminPin(e.target.value.replace(/\D/g, "").slice(0, 4));
                      setError("");
                    }}
                    placeholder="••••"
                    className="h-input w-full rounded-xl px-3 py-2.5 text-center text-lg font-extrabold tracking-[0.4em]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="setup-admin-pin-confirm"
                    className="mb-1 block text-[11px] font-semibold text-[var(--h-text-2)]"
                  >
                    Dobara Daalein
                  </label>
                  <input
                    id="setup-admin-pin-confirm"
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={adminPinConfirm}
                    onChange={(e) => {
                      setAdminPinConfirm(
                        e.target.value.replace(/\D/g, "").slice(0, 4)
                      );
                      setError("");
                    }}
                    placeholder="••••"
                    className="h-input w-full rounded-xl px-3 py-2.5 text-center text-lg font-extrabold tracking-[0.4em]"
                  />
                </div>
              </div>
            </div>

            {error && (
              <p
                style={{
                  backgroundColor: "var(--h-danger-soft)",
                  borderColor: "var(--h-danger-border)",
                  color: "var(--h-danger-text)",
                }}
                className="rounded-xl border px-3 py-2 text-xs font-semibold"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isHashing}
              className="h-accent-btn flex h-12 w-full items-center justify-center rounded-2xl text-base font-extrabold transition active:scale-[0.98] disabled:opacity-50"
            >
              {isHashing ? "PIN Save Ho Raha Hai..." : "Aage Badhein"}
            </button>

            {supabaseReady && (
              <div className="border-t border-[var(--h-border)] pt-3">
                <button
                  type="button"
                  onClick={() => setShowCloudLogin((prev) => !prev)}
                  className="flex w-full items-center justify-center gap-1.5 text-xs font-bold text-[var(--h-accent-text)]"
                >
                  <Cloud className="h-3.5 w-3.5" />
                  {showCloudLogin
                    ? "Wapas Setup par jayein"
                    : "Pehle se Supabase backup hai? Log In karein"}
                </button>
              </div>
            )}
          </form>
        ) : null}

        {step === "form" && showCloudLogin && supabaseReady && (
          <form onSubmit={handleCloudSignIn} className="mt-3 space-y-2.5">
            <input
              type="email"
              value={cloudEmail}
              onChange={(e) => setCloudEmail(e.target.value)}
              placeholder="Email address"
              required
              className="h-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
            <input
              type="password"
              value={cloudPassword}
              onChange={(e) => setCloudPassword(e.target.value)}
              placeholder="Password"
              required
              className="h-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
            {cloudMsg && (
              <p className="text-xs font-semibold text-[var(--h-accent-text)]">
                {cloudMsg}
              </p>
            )}
            <button
              type="submit"
              disabled={cloudBusy}
              className="h-subtle flex h-11 w-full items-center justify-center rounded-xl border text-xs font-extrabold text-[var(--h-text)]"
            >
              {cloudBusy ? "Logging in..." : "Log In & Restore Data"}
            </button>
          </form>
        )}

        {step === "recovery" && (
          <div className="space-y-4">
            <div
              style={{
                backgroundColor: "var(--h-warn-soft)",
                borderColor: "var(--h-warn-border)",
              }}
              className="rounded-2xl border p-4 text-center"
            >
              <p className="text-xs font-semibold text-[var(--h-warn-text)]">
                Ye 8-character recovery code sirf ek baar dikh raha hai. Ise
                diary ya safe jagah likh lein!
              </p>
              <div className="mt-3 flex items-center justify-center gap-2">
                <span className="h-input rounded-xl px-4 py-2.5 font-mono text-2xl font-black tracking-widest text-[var(--h-accent-text)]">
                  {formatRecoveryCode(recoveryCodePlain)}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  aria-label="Recovery code copy karein"
                  className="h-subtle flex h-12 w-12 items-center justify-center rounded-xl border text-[var(--h-text)]"
                >
                  {copied ? (
                    <Check className="h-5 w-5 text-[var(--h-accent-text)]" />
                  ) : (
                    <Copy className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            <label className="h-subtle flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5">
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={(e) => setAcknowledged(e.target.checked)}
                className="h-5 w-5 rounded accent-[var(--h-accent)]"
              />
              <span className="text-sm font-bold text-[var(--h-text)]">
                Maine code likh liya
              </span>
            </label>

            <button
              type="button"
              disabled={!acknowledged}
              onClick={handleFinish}
              className="h-accent-btn flex h-12 w-full items-center justify-center rounded-2xl text-base font-extrabold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Hisaab Shuru Karein
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
