"use client";

import { useState } from "react";
import { Check, Copy, KeyRound, ShieldCheck } from "lucide-react";
import {
  formatRecoveryCode,
  generateRecoveryCode,
  generateSaltHex,
  hashSecret,
} from "@/lib/crypto";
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

      // Clear plaintext PIN inputs immediately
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
      // Ignore clipboard failures on restricted contexts
    }
  };

  const handleFinish = () => {
    if (!pendingSecurity || !acknowledged) return;
    setRecoveryCodePlain("");
    onComplete(pendingSecurity);
  };

  return (
    <div className="min-h-dvh bg-slate-950 px-4 py-6 text-slate-100">
      <div className="mx-auto max-w-md rounded-3xl border border-slate-800 bg-slate-900/90 p-5 shadow-2xl">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500 text-slate-950">
            {step === "form" ? (
              <ShieldCheck className="h-6 w-6" />
            ) : (
              <KeyRound className="h-6 w-6" />
            )}
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-white">
              {step === "form"
                ? "Hisaab Security Setup"
                : "Apna Recovery Code Likhein"}
            </h1>
            <p className="text-xs text-slate-400">
              {step === "form"
                ? "App aur Admin lock set karein (100% offline)"
                : "PIN bhoolne par sirf isi code se reset hoga"}
            </p>
          </div>
        </div>

        {hasExistingData && step === "form" && (
          <div className="mb-4 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
            Aapka purana staff, attendance aur kharcha data bilkul safe hai.
            Setup ke baad wahi milega.
          </div>
        )}

        {step === "form" ? (
          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="setup-owner-name"
                className="mb-1.5 block text-xs font-semibold text-slate-300"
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
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-3 text-sm font-semibold text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5 space-y-3">
              <div>
                <p className="text-xs font-bold text-emerald-400">
                  1. App PIN (4 digits)
                </p>
                <p className="text-[11px] text-slate-400">
                  App kholne aur aaj ki attendance ke liye
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="setup-app-pin"
                    className="mb-1 block text-[11px] font-semibold text-slate-300"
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
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-center text-lg font-extrabold tracking-[0.4em] text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="setup-app-pin-confirm"
                    className="mb-1 block text-[11px] font-semibold text-slate-300"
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
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-center text-lg font-extrabold tracking-[0.4em] text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-amber-500/30 bg-amber-950/15 p-3.5 space-y-3">
              <div>
                <p className="text-xs font-bold text-amber-300">
                  2. Admin PIN (Alag 4 digits)
                </p>
                <p className="text-[11px] text-slate-400">
                  Past date edit, delete, import aur Clear All ke liye (App PIN
                  se alag hona zaroori hai)
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="setup-admin-pin"
                    className="mb-1 block text-[11px] font-semibold text-slate-300"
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
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-center text-lg font-extrabold tracking-[0.4em] text-white placeholder-slate-600 focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="setup-admin-pin-confirm"
                    className="mb-1 block text-[11px] font-semibold text-slate-300"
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
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-center text-lg font-extrabold tracking-[0.4em] text-white placeholder-slate-600 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {error && (
              <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isHashing}
              className="flex h-12 w-full items-center justify-center rounded-2xl bg-emerald-500 text-base font-extrabold text-slate-950 shadow-lg shadow-emerald-950/50 transition active:scale-[0.98] hover:bg-emerald-400 disabled:opacity-50"
            >
              {isHashing ? "PIN Save Ho Raha Hai..." : "Aage Badhein"}
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-center">
              <p className="text-xs font-semibold text-amber-200">
                Ye 8-character recovery code sirf ek baar dikh raha hai. Ise
                diary ya safe jagah likh lein!
              </p>
              <div className="mt-3 flex items-center justify-center gap-2">
                <span className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 font-mono text-2xl font-black tracking-widest text-emerald-400">
                  {formatRecoveryCode(recoveryCodePlain)}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  aria-label="Recovery code copy karein"
                  className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
                >
                  {copied ? (
                    <Check className="h-5 w-5 text-emerald-400" />
                  ) : (
                    <Copy className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5">
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={(e) => setAcknowledged(e.target.checked)}
                className="h-5 w-5 rounded border-slate-600 bg-slate-900 accent-emerald-500"
              />
              <span className="text-sm font-bold text-slate-100">
                Maine code likh liya
              </span>
            </label>

            <button
              type="button"
              disabled={!acknowledged}
              onClick={handleFinish}
              className="flex h-12 w-full items-center justify-center rounded-2xl bg-emerald-500 text-base font-extrabold text-slate-950 shadow-lg shadow-emerald-950/50 transition active:scale-[0.98] hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Hisaab Shuru Karein
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
