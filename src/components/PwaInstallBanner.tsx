"use client";

import { useState } from "react";
import { Download, Smartphone, X } from "lucide-react";
import { AppLanguage } from "@/types/hisaab";

interface PwaInstallBannerProps {
  language: AppLanguage;
  onInstall: () => Promise<"accepted" | "dismissed" | "unavailable">;
  onDismiss: () => void;
}

export function PwaInstallBanner({
  language,
  onInstall,
  onDismiss,
}: PwaInstallBannerProps) {
  const isHindi = language === "hindi";
  const [showManualHint, setShowManualHint] = useState(false);

  const handleInstallClick = async () => {
    const outcome = await onInstall();
    if (outcome === "unavailable") {
      setShowManualHint(true);
    }
  };

  return (
    <div className="h-glass-surface mb-4 rounded-2xl p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="h-accent-pill flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
            <Smartphone className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-extrabold text-[var(--h-text)]">
              {isHindi
                ? "फ़ोन पर ऐप की तरह इंस्टॉल करें"
                : "Phone mein App ki tarah Install karein"}
            </p>
            <p className="truncate text-[11px] text-[var(--h-muted)]">
              {isHindi
                ? "सीधे होम स्क्रीन से बिना ब्राउज़र खोलें"
                : "Seedhe Home Screen se kholein, bina Chrome bar"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => void handleInstallClick()}
            className="h-accent-btn flex h-8 items-center gap-1 rounded-xl px-2.5 text-[11px] font-extrabold transition active:scale-95"
          >
            <Download className="h-3.5 w-3.5" />
            App Install karein
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Install banner band karein"
            className="h-subtle flex h-8 w-8 items-center justify-center rounded-xl border text-[var(--h-muted)] transition active:scale-95"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {showManualHint && (
        <p className="mt-2 rounded-xl border border-[var(--h-border)] px-2.5 py-1.5 text-[11px] text-[var(--h-muted)]">
          Chrome mein upar <strong className="text-[var(--h-text)]">⋮</strong>{" "}
          tap karein →{" "}
          <strong className="text-[var(--h-text)]">Install app</strong> /{" "}
          <strong className="text-[var(--h-text)]">Add to Home screen</strong>{" "}
          (iPhone Safari mein Share → Add to Home Screen).
        </p>
      )}
    </div>
  );
}
