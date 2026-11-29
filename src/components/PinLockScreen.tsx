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

  const [recoveryInput, setRecoveryInput] = useState("");
  const [newAppPin, setNewAppPin] = useState("");
  const [newAppPinConfirm, setNewAppPinConfirm] = useState("");
  const [newAdminPin, setNewAdminPin] = useState("");
  const [newAdminPinConfirm, setNewAdminPinConfirm] = useState("");
  const [forgotError, setForgotError] = useState("");
  const [isResetting, setIsResetting] = useState(false);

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
    <div className="flex min-h-dvh items-center justify-center px-4 py-6 text-[var(--h-text)]">
      <div className="h-glass-surface h-animate-tab w-full max-w-md p-5">
        {mode === "lock" && (
          <div className="space-y-5 text-center">
            <div className="h-accent-pill mx-auto flex h-14 w-14 items-center justify-center rounded-2xl">
              <Lock className="h-7 w-7" />
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--h-accent-text)]">
                Hisaab Locked
              </p>
              <h1 className="mt-1 text-xl font-extrabold text-[var(--h-text)]">
                Namaste, {security.ownerName}
              </h1>
              <p className="mt-0.5 text-xs text-[var(--h-muted)]">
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
              <p
                style={{
                  backgroundColor: "var(--h-danger-soft)",
                  borderColor: "var(--h-danger-border)",
                  color: "var(--h-danger-text)",
                }}
                className="rounded-xl border px-3 py-2 text-xs font-bold"
              >
                5 galat koshish. {secondsLeft}s baad dobara try karein.
              </p>
            ) : error ? (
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
            ) : null}

            <button
              type="button"
              onClick={() => {
                setForgotError("");
                setMode("forgot");
              }}
              className="text-xs font-bold text-[var(--h-accent-text)] hover:opacity-80"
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
                className="h-subtle flex h-9 w-9 items-center justify-center rounded-xl border text-[var(--h-text-2)]"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div>
                <h2 className="text-base font-extrabold text-[var(--h-text)]">
                  Dono PIN Reset Karein
                </h2>
                <p className="text-xs text-[var(--h-muted)]">
                  8-character recovery code use karein
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor="forgot-recovery"
                className="mb-1 block text-xs font-semibold text-[var(--h-text-2)]"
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
                className="h-input w-full rounded-xl px-3.5 py-2.5 text-center font-mono text-base font-bold tracking-widest"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[var(--h-text-2)]">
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
                  className="h-input w-full rounded-xl px-3 py-2.5 text-center text-lg font-extrabold tracking-[0.35em]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[var(--h-text-2)]">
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
                  className="h-input w-full rounded-xl px-3 py-2.5 text-center text-lg font-extrabold tracking-[0.35em]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[var(--h-text-2)]">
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
                  className="h-input w-full rounded-xl px-3 py-2.5 text-center text-lg font-extrabold tracking-[0.35em]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[var(--h-text-2)]">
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
                  className="h-input w-full rounded-xl px-3 py-2.5 text-center text-lg font-extrabold tracking-[0.35em]"
                />
              </div>
            </div>

            {forgotError && (
              <p
                style={{
                  backgroundColor: "var(--h-danger-soft)",
                  borderColor: "var(--h-danger-border)",
                  color: "var(--h-danger-text)",
                }}
                className="rounded-xl border px-3 py-2 text-xs font-semibold"
              >
                {forgotError}
              </p>
            )}

            <button
              type="submit"
              disabled={isResetting}
              className="h-accent-btn flex h-12 w-full items-center justify-center rounded-2xl text-sm font-extrabold transition active:scale-[0.98]"
            >
              {isResetting ? "Reset Ho Raha Hai..." : "PINs Reset Karein"}
            </button>
          </form>
        )}

        {mode === "new_recovery" && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-accent-btn flex h-10 w-10 items-center justify-center rounded-xl">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-[var(--h-text)]">
                  Naya Recovery Code
                </h2>
                <p className="text-xs text-[var(--h-muted)]">
                  PINs reset ho gaye! Ye naya code likh lein
                </p>
              </div>
            </div>

            <div
              style={{
                backgroundColor: "var(--h-warn-soft)",
                borderColor: "var(--h-warn-border)",
              }}
              className="rounded-2xl border p-4 text-center"
            >
              <div className="flex items-center justify-center gap-2">
                <span className="h-input rounded-xl px-4 py-2.5 font-mono text-2xl font-black tracking-widest text-[var(--h-accent-text)]">
                  {formatRecoveryCode(newRecoveryPlain)}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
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
              disabled={!acknowledged || !pendingSecurity}
              onClick={() => {
                if (!pendingSecurity) return;
                setNewRecoveryPlain("");
                onResetSecurity(pendingSecurity);
              }}
              className="h-accent-btn flex h-12 w-full items-center justify-center rounded-2xl text-base font-extrabold disabled:opacity-40"
            >
              App Kholen
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
