"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Check, Copy, KeyRound, Lock } from "lucide-react";
import {
  formatRecoveryCode,
  generateRecoveryCode,
  generateSaltHex,
  hashSecret,
  normalizeRecoveryCode,
  verifySecret,
} from "@/lib/crypto";
import { SecurityConfig } from "@/types/hisaab";
import { PinPad } from "./PinPad";

const GUARD_STORAGE_KEY = "hisaab_app_pin_guard_v1";
const MAX_ATTEMPTS = 5;
const COOLDOWN_MS = 30_000;

interface PinLockScreenProps {
  security: SecurityConfig;
  onUnlock: () => void;
  onResetSecurity: (nextSecurity: SecurityConfig) => void;
}

function readGuard(): { attempts: number; lockoutUntil: number } {
  if (typeof window === "undefined") return { attempts: 0, lockoutUntil: 0 };
  try {
    const raw = window.localStorage.getItem(GUARD_STORAGE_KEY);
    if (!raw) return { attempts: 0, lockoutUntil: 0 };
    const parsed = JSON.parse(raw);
    return {
      attempts: Number(parsed.attempts) || 0,
      lockoutUntil: Number(parsed.lockoutUntil) || 0,
    };
  } catch {
    return { attempts: 0, lockoutUntil: 0 };
  }
}

function writeGuard(attempts: number, lockoutUntil: number): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      GUARD_STORAGE_KEY,
      JSON.stringify({ attempts, lockoutUntil })
    );
  } catch {
    // Ignore storage errors
  }
}

export function PinLockScreen({
  security,
  onUnlock,
  onResetSecurity,
}: PinLockScreenProps) {
  const [mode, setMode] = useState<"lock" | "forgot" | "new_recovery">("lock");
  const [pin, setPin] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  // Forgot PIN state
  const [recoveryInput, setRecoveryInput] = useState("");
  const [newAppPin, setNewAppPin] = useState("");
  const [newAppPinConfirm, setNewAppPinConfirm] = useState("");
  const [newAdminPin, setNewAdminPin] = useState("");
  const [newAdminPinConfirm, setNewAdminPinConfirm] = useState("");
  const [forgotError, setForgotError] = useState("");
  const [isResetting, setIsResetting] = useState(false);

  // New recovery code after reset
  const [pendingSecurity, setPendingSecurity] = useState<SecurityConfig | null>(
    null
  );
  const [newRecoveryPlain, setNewRecoveryPlain] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const guard = readGuard();
    setAttempts(guard.attempts);
    setLockoutUntil(guard.lockoutUntil);
  }, []);

  useEffect(() => {
    if (!lockoutUntil || lockoutUntil <= Date.now()) {
      setSecondsLeft(0);
      return;
    }

    const updateTimer = () => {
      const remainingMs = lockoutUntil - Date.now();
      if (remainingMs <= 0) {
        setSecondsLeft(0);
        setLockoutUntil(0);
        setAttempts(0);
        writeGuard(0, 0);
        setError("");
      } else {
        setSecondsLeft(Math.ceil(remainingMs / 1000));
      }
    };

    updateTimer();
    const id = window.setInterval(updateTimer, 500);
    return () => window.clearInterval(id);
  }, [lockoutUntil]);

  const isLockedOut = secondsLeft > 0;

  const handlePinComplete = async (enteredPin: string) => {
    if (isLockedOut || checking) return;
    setChecking(true);
    setError("");
    try {
      const ok = await verifySecret(
        enteredPin,
        security.appPinHash,
        security.appPinSalt
      );
      if (ok) {
        writeGuard(0, 0);
        setAttempts(0);
        setPin("");
        onUnlock();
        return;
      }

      const nextAttempts = attempts + 1;
      setPin("");
      if (nextAttempts >= MAX_ATTEMPTS) {
        const until = Date.now() + COOLDOWN_MS;
        setAttempts(nextAttempts);
        setLockoutUntil(until);
        writeGuard(nextAttempts, until);
        setError("5 galat koshish. 30 seconds baad dobara try karein.");
      } else {
        setAttempts(nextAttempts);
        writeGuard(nextAttempts, 0);
        setError(
          `Galat App PIN (${nextAttempts}/${MAX_ATTEMPTS} galat koshish).`
        );
      }
    } finally {
      setChecking(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeRecoveryCode(recoveryInput);
    if (normalized.length !== 8) {
      setForgotError("8-character recovery code daalein.");
      return;
    }
    if (!/^\d{4}$/.test(newAppPin)) {
      setForgotError("Naya App PIN 4 digits ka hona chahiye.");
      return;
    }
    if (newAppPin !== newAppPinConfirm) {
      setForgotError("Dono naye App PIN match nahi hue.");
      return;
    }
    if (!/^\d{4}$/.test(newAdminPin)) {
      setForgotError("Naya Admin PIN 4 digits ka hona chahiye.");
      return;
    }
    if (newAdminPin !== newAdminPinConfirm) {
      setForgotError("Dono naye Admin PIN match nahi hue.");
      return;
    }
    if (newAppPin === newAdminPin) {
      setForgotError("Admin PIN aur App PIN alag-alag hone chahiye.");
      return;
    }

    setForgotError("");
    setIsResetting(true);
    try {
      const recoveryOk = await verifySecret(
        normalized,
        security.recoveryCodeHash,
        security.recoveryCodeSalt
      );
      if (!recoveryOk) {
        setForgotError("Recovery code galat hai. Sahi 8-character code daalein.");
        return;
      }

      const appSalt = generateSaltHex();
      const adminSalt = generateSaltHex();
      const nextRecoveryPlain = generateRecoveryCode();
      const nextRecoverySalt = generateSaltHex();

      const [appPinHash, adminPinHash, recoveryCodeHash] = await Promise.all([
        hashSecret(newAppPin, appSalt),
        hashSecret(newAdminPin, adminSalt),
        hashSecret(nextRecoveryPlain, nextRecoverySalt),
      ]);

      const nextConfig: SecurityConfig = {
        ...security,
        appPinHash,
        appPinSalt: appSalt,
        adminPinHash,
        adminPinSalt: adminSalt,
        recoveryCodeHash,
        recoveryCodeSalt: nextRecoverySalt,
        updatedAt: new Date().toISOString(),
      };

      setRecoveryInput("");
      setNewAppPin("");
      setNewAppPinConfirm("");
      setNewAdminPin("");
      setNewAdminPinConfirm("");
      writeGuard(0, 0);
      setAttempts(0);
      setLockoutUntil(0);

      setPendingSecurity(nextConfig);
      setNewRecoveryPlain(nextRecoveryPlain);
      setAcknowledged(false);
      setMode("new_recovery");
    } finally {
      setIsResetting(false);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(formatRecoveryCode(newRecoveryPlain));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-slate-950 px-4 py-6 text-slate-100">
      <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900/90 p-5 shadow-2xl">
        {mode === "lock" && (
          <div className="space-y-5 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
              <Lock className="h-7 w-7" />
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Hisaab Locked
              </p>
              <h1 className="mt-1 text-xl font-extrabold text-white">
                Namaste, {security.ownerName}
              </h1>
              <p className="mt-0.5 text-xs text-slate-400">
                Aage badhne ke liye 4-digit App PIN daalein
              </p>
            </div>

            <PinPad
              value={pin}
              onChange={setPin}
              disabled={isLockedOut || checking}
              onComplete={handlePinComplete}
            />

            {isLockedOut ? (
              <p className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-200">
                5 galat koshish. {secondsLeft}s baad dobara try karein.
              </p>
            ) : error ? (
              <p className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-300">
                {error}
              </p>
            ) : null}

            <button
              type="button"
              onClick={() => {
                setForgotError("");
                setMode("forgot");
              }}
              className="text-xs font-bold text-emerald-400 hover:text-emerald-300"
            >
              PIN bhool gaye?
            </button>
          </div>
        )}

        {mode === "forgot" && (
          <form onSubmit={handleResetSubmit} className="space-y-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMode("lock")}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 text-slate-300"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div>
                <h2 className="text-base font-extrabold text-white">
                  Dono PIN Reset Karein
                </h2>
                <p className="text-xs text-slate-400">
                  8-character recovery code use karein
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor="forgot-recovery"
                className="mb-1 block text-xs font-semibold text-slate-300"
              >
                Recovery Code (8 characters)
              </label>
              <input
                id="forgot-recovery"
                type="text"
                value={recoveryInput}
                onChange={(e) => {
                  setRecoveryInput(e.target.value.toUpperCase());
                  setForgotError("");
                }}
                placeholder="XXXX-XXXX"
                maxLength={12}
                autoFocus
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-center font-mono text-base font-bold tracking-widest text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-300">
                  Naya App PIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={newAppPin}
                  onChange={(e) => {
                    setNewAppPin(e.target.value.replace(/\D/g, "").slice(0, 4));
                    setForgotError("");
                  }}
                  placeholder="••••"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-center text-lg font-extrabold tracking-[0.35em] text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-300">
                  App PIN Confirm
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={newAppPinConfirm}
                  onChange={(e) => {
                    setNewAppPinConfirm(
                      e.target.value.replace(/\D/g, "").slice(0, 4)
                    );
                    setForgotError("");
                  }}
                  placeholder="••••"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-center text-lg font-extrabold tracking-[0.35em] text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-300">
                  Naya Admin PIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={newAdminPin}
                  onChange={(e) => {
                    setNewAdminPin(
                      e.target.value.replace(/\D/g, "").slice(0, 4)
                    );
                    setForgotError("");
                  }}
                  placeholder="••••"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-center text-lg font-extrabold tracking-[0.35em] text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-300">
                  Admin PIN Confirm
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={newAdminPinConfirm}
                  onChange={(e) => {
                    setNewAdminPinConfirm(
                      e.target.value.replace(/\D/g, "").slice(0, 4)
                    );
                    setForgotError("");
                  }}
                  placeholder="••••"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-center text-lg font-extrabold tracking-[0.35em] text-white"
                />
              </div>
            </div>

            {forgotError && (
              <p className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-300">
                {forgotError}
              </p>
            )}

            <button
              type="submit"
              disabled={isResetting}
              className="flex h-12 w-full items-center justify-center rounded-2xl bg-emerald-500 text-sm font-extrabold text-slate-950 transition active:scale-[0.98]"
            >
              {isResetting ? "Reset Ho Raha Hai..." : "PINs Reset Karein"}
            </button>
          </form>
        )}

        {mode === "new_recovery" && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 text-slate-950">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-white">
                  Naya Recovery Code
                </h2>
                <p className="text-xs text-slate-400">
                  PINs reset ho gaye! Ye naya code likh lein
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-center">
              <div className="flex items-center justify-center gap-2">
                <span className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 font-mono text-2xl font-black tracking-widest text-emerald-400">
                  {formatRecoveryCode(newRecoveryPlain)}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-200"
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
              disabled={!acknowledged || !pendingSecurity}
              onClick={() => {
                if (!pendingSecurity) return;
                setNewRecoveryPlain("");
                onResetSecurity(pendingSecurity);
              }}
              className="flex h-12 w-full items-center justify-center rounded-2xl bg-emerald-500 text-base font-extrabold text-slate-950 disabled:opacity-40"
            >
              App Kholen
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
