"use client";

import { useCallback, useEffect, useState } from "react";

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

declare global {
  interface Window {
    __hisaabInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

const BANNER_DISMISSED_KEY = "hisaab_install_banner_dismissed_v1";

function checkIsStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const displayStandalone = window.matchMedia?.(
    "(display-mode: standalone)"
  ).matches;
  const iosStandalone = Boolean(
    (window.navigator as Navigator & { standalone?: boolean }).standalone
  );
  const androidAppReferrer =
    typeof document !== "undefined" &&
    document.referrer.startsWith("android-app://");
  return Boolean(displayStandalone || iosStandalone || androidAppReferrer);
}

function readBannerDismissed(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(BANNER_DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

function writeBannerDismissed(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(BANNER_DISMISSED_KEY, "1");
  } catch {
    // Ignore storage errors
  }
}

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;

    setIsInstalled(checkIsStandalone());
    setBannerDismissed(readBannerDismissed());

    if (window.__hisaabInstallPrompt) {
      setDeferredPrompt(window.__hisaabInstallPrompt);
    }

    const handleEarlyPrompt = () => {
      if (window.__hisaabInstallPrompt) {
        setDeferredPrompt(window.__hisaabInstallPrompt);
      }
    };

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const bip = e as BeforeInstallPromptEvent;
      window.__hisaabInstallPrompt = bip;
      setDeferredPrompt(bip);
    };

    const handleAppInstalled = () => {
      window.__hisaabInstallPrompt = null;
      setDeferredPrompt(null);
      setIsInstalled(true);
      writeBannerDismissed();
      setBannerDismissed(true);
    };

    const mediaQuery = window.matchMedia?.("(display-mode: standalone)");
    const handleDisplayModeChange = () => {
      setIsInstalled(checkIsStandalone());
    };

    window.addEventListener("hisaab-pwa-prompt", handleEarlyPrompt);
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    mediaQuery?.addEventListener?.("change", handleDisplayModeChange);

    return () => {
      window.removeEventListener("hisaab-pwa-prompt", handleEarlyPrompt);
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
      mediaQuery?.removeEventListener?.("change", handleDisplayModeChange);
    };
  }, []);

  const dismissOneTimeBanner = useCallback(() => {
    writeBannerDismissed();
    setBannerDismissed(true);
  }, []);

  const promptInstall = useCallback(async (): Promise<
    "accepted" | "dismissed" | "unavailable"
  > => {
    const promptEvent = deferredPrompt || window.__hisaabInstallPrompt;
    if (!promptEvent) {
      return "unavailable";
    }
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      window.__hisaabInstallPrompt = null;
      setDeferredPrompt(null);
      if (choice.outcome === "accepted") {
        setIsInstalled(true);
        writeBannerDismissed();
        setBannerDismissed(true);
      }
      return choice.outcome;
    } catch {
      return "unavailable";
    }
  }, [deferredPrompt]);

  return {
    isInstalled,
    canNativePrompt: Boolean(deferredPrompt),
    showOneTimeBanner: !isInstalled && !bannerDismissed,
    dismissOneTimeBanner,
    promptInstall,
  };
}
