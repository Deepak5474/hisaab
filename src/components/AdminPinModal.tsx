"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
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

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
    };
  }, []);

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

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
      onTouchStart={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="h-glass-modal h-animate-modal w-full max-w-md rounded-t-3xl p-5 pb-7 sm:rounded-3xl"
      >
        <div className="mb-4 flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div
              style={{
                backgroundColor: "var(--h-warn-soft)",
                color: "var(--h-warn-text)",
              }}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            >
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[var(--h-text)]">
                Admin PIN Zaroori Hai
              </h3>
              <p className="text-xs text-[var(--h-text-2)]">{reason}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Band karein"
            className="h-subtle flex h-9 w-9 items-center justify-center rounded-xl border text-[var(--h-text-2)]"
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
          <p
            style={{
              backgroundColor: "var(--h-danger-soft)",
              borderColor: "var(--h-danger-border)",
              color: "var(--h-danger-text)",
            }}
            className="mt-4 rounded-xl border px-3 py-2 text-center text-xs font-bold"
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
            className="mt-4 rounded-xl border px-3 py-2 text-center text-xs font-semibold"
          >
            {error}
          </p>
        ) : (
          <p className="mt-4 text-center text-[11px] text-[var(--h-muted)]">
            Admin PIN sahi hone par 2 minute tak back-date edits khul jayenge.
          </p>
        )}
      </div>
    </div>,
    document.body
  );
}
