"use client";

import { useEffect } from "react";

function collectShellAssetUrls(): string[] {
  if (typeof document === "undefined") return [];
  const urls = new Set<string>(["/"]);
  const origin = window.location.origin;

  document
    .querySelectorAll<HTMLScriptElement>("script[src]")
    .forEach((el) => {
      try {
        const u = new URL(el.src, origin);
        if (u.origin === origin && u.pathname.startsWith("/_next/static/")) {
          urls.add(u.pathname + u.search);
        }
      } catch {
        // Ignore invalid URL
      }
    });

  document
    .querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"][href]')
    .forEach((el) => {
      try {
        const u = new URL(el.href, origin);
        if (u.origin === origin && u.pathname.startsWith("/_next/static/")) {
          urls.add(u.pathname + u.search);
        }
      } catch {
        // Ignore invalid URL
      }
    });

  return Array.from(urls);
}

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      process.env.NODE_ENV !== "production"
    ) {
      return;
    }

    let refreshing = false;
    let hadController = Boolean(navigator.serviceWorker.controller);

    const handleControllerChange = () => {
      if (!hadController) {
        hadController = true;
        return;
      }
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener(
      "controllerchange",
      handleControllerChange
    );

    const sendRuntimeShellAssets = async (reg: ServiceWorkerRegistration) => {
      const urls = collectShellAssetUrls();
      const target = reg.active || navigator.serviceWorker.controller;
      if (target && urls.length > 0) {
        target.postMessage({ type: "CACHE_ASSETS", urls });
      }
    };

    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then((registration) => {
        void registration.update();
        void sendRuntimeShellAssets(registration);

        registration.addEventListener("updatefound", () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener("statechange", () => {
            if (
              installing.state === "installed" &&
              navigator.serviceWorker.controller
            ) {
              installing.postMessage({ type: "SKIP_WAITING" });
            }
          });
        });

        const handleVisibility = () => {
          if (!document.hidden && navigator.onLine) {
            void registration.update();
          }
        };
        document.addEventListener("visibilitychange", handleVisibility);
      })
      .catch(() => {
        // Ignore registration errors if offline or unsupported
      });

    return () => {
      navigator.serviceWorker.removeEventListener(
        "controllerchange",
        handleControllerChange
      );
    };
  }, []);

  return null;
}
