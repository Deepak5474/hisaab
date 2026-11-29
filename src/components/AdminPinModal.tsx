"use client";

import { useEffect, useState } from "react";
import { ShieldAlert, X } from "lucide-react";
import { verifySecret } from "@/lib/crypto";
import { SecurityConfig } from "@/types/hisaab";
import { PinPad } from "./PinPad";

const ADMIN_GUARD_KEY = "hisaab_admin_pin_guard_v1";
const MAX_ATTEMPTS = 5;
const COOLDOWN_MS = 30_000;

interface AdminPinModalProps {
  reason: string;
  security: SecurityConfig;
  onSuccess: () => void;
  onClose: () => void;
}

function readAdminGuard(): { attempts: number; lockoutUntil: number } {
  if (typeof window === "undefined") return { attempts: 0, lockoutUntil: 0 };
  try {
    const raw = window.localStorage.getItem(ADMIN_GUARD_KEY);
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

function writeAdminGuard(attempts: number, lockoutUntil: number): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      ADMIN_GUARD_KEY,
      JSON.stringify({ attempts, lockoutUntil })
    );
  } catch {
    // Ignore storage errors
  }
}

export function AdminPinModal({
  reason,
  security,
  onSuccess,
  onClose,
}: AdminPinModalProps) {
  const [pin, setPin] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    const g = readAdminGuard();
    setAttempts(g.attempts);
    setLockoutUntil(g.lockoutUntil);
  }, []);

  useEffect(() => {
    if (!lockoutUntil || lockoutUntil <= Date.now()) {
      setSecondsLeft(0);
      return;
    }
    const tick = () => {
      const rem = lockoutUntil - Date.now();
      if (rem <= 0) {
        setSecondsLeft(0);
        setLockoutUntil(0);
        setAttempts(0);
        writeAdminGuard(0, 0);
        setError("");
      } else {
        setSecondsLeft(Math.ceil(rem / 1000));
      }
    };
    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [lockoutUntil]);

  const isLockedOut = secondsLeft > 0;

  const handleComplete = async (enteredPin: string) => {
    if (isLockedOut || checking) return;
    setChecking(true);
    setError("");
    try {
      const ok = await verifySecret(
        enteredPin,
        security.adminPinHash,
        security.adminPinSalt
      );
      if (ok) {
        writeAdminGuard(0, 0);
        onSuccess();
        return;
      }

      const nextAttempts = attempts + 1;
      setPin("");
      if (nextAttempts >= MAX_ATTEMPTS) {
        const until = Date.now() + COOLDOWN_MS;
        setAttempts(nextAttempts);
        setLockoutUntil(until);
        writeAdminGuard(nextAttempts, until);
        setError("5 galat koshish. 30 seconds baad dobara try karein.");
      } else {
        setAttempts(nextAttempts);
        writeAdminGuard(nextAttempts, 0);
        setError(
          `Galat Admin PIN (${nextAttempts}/${MAX_ATTEMPTS} galat koshish).`
        );
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl border border-amber-500/35 bg-slate-900 p-5 pb-7 shadow-2xl sm:rounded-3xl"
      >
        <div className="mb-4 flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">
                Admin PIN Zaroori Hai
              </h3>
              <p className="text-xs text-slate-300">{reason}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Band karein"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 text-slate-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <PinPad
          value={pin}
          onChange={setPin}
          disabled={isLockedOut || checking}
          onComplete={handleComplete}
        />

        {isLockedOut ? (
          <p className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-center text-xs font-bold text-rose-200">
            5 galat koshish. {secondsLeft}s baad dobara try karein.
          </p>
        ) : error ? (
          <p className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-center text-xs font-semibold text-rose-300">
            {error}
          </p>
        ) : (
          <p className="mt-4 text-center text-[11px] text-slate-400">
            Admin PIN sahi hone par 2 minute tak back-date edits khul jayenge.
          </p>
        )}
      </div>
    </div>
  );
}
