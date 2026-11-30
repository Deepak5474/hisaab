"use client";

import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Image as ImageIcon,
  Pencil,
  Phone,
  Trash2,
  X,
} from "lucide-react";
import { resizeProfilePhoto } from "@/lib/imageResize";
import {
  AdminProfile,
  AppLanguage,
  AppTheme,
  HisaabData,
  PlanSummary,
  SecurityConfig,
  SyncStatus,
} from "@/types/hisaab";
import type { CloudUserInfo } from "./CloudSyncCard";
import { SettingsTab } from "./SettingsTab";

interface SideMenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  data: HisaabData;
  onUpdateProfile: (profile: AdminProfile) => void;
  onImportData: (nextData: HisaabData) => void;
  onClearAll: () => void;
  onUpdateSecurity: (nextSecurity: SecurityConfig) => void;
  onSetLanguage: (language: AppLanguage) => void;
  onSetReminderTime: (time: string) => void;
  onSetTheme: (theme: AppTheme) => void;
  onRequireAdmin: (reason: string, action: () => void) => void;
  isAdminUnlocked: boolean;
  adminSecondsLeft: number;
  onLockAdminNow: () => void;
  onLockAppNow: () => void;
  cloudUser: CloudUserInfo | null;
  syncStatus: SyncStatus;
  isPasswordRecovery: boolean;
  onSyncNow: () => Promise<void>;
  onClearPasswordRecovery: () => void;
  planSummary: PlanSummary;
  onRefreshPlan: () => Promise<void>;
  onLoggedOut: () => void;
  isPwaInstalled: boolean;
  onInstallApp: () => Promise<"accepted" | "dismissed" | "unavailable">;
}

export function SideMenuDrawer({
  isOpen,
  onClose,
  data,
  onUpdateProfile,
  onImportData,
  onClearAll,
  onUpdateSecurity,
  onSetLanguage,
  onSetReminderTime,
  onSetTheme,
  onRequireAdmin,
  isAdminUnlocked,
  adminSecondsLeft,
  onLockAdminNow,
  onLockAppNow,
  cloudUser,
  syncStatus,
  isPasswordRecovery,
  onSyncNow,
  onClearPasswordRecovery,
  planSummary,
  onRefreshPlan,
  onLoggedOut,
  isPwaInstalled,
  onInstallApp,
}: SideMenuDrawerProps) {
  const [rendered, setRendered] = useState(isOpen);
  const [visible, setVisible] = useState(false);

  // Swipe-left to close state
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const [dragOffsetX, setDragOffsetX] = useState(0);

  // Profile Edit Modal state
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [ownerNameInput, setOwnerNameInput] = useState("");
  const [businessNameInput, setBusinessNameInput] = useState("");
  const [mobileInput, setMobileInput] = useState("");
  const [photoInput, setPhotoInput] = useState<string | undefined>(undefined);
  const [profileError, setProfileError] = useState("");
  const [isResizingPhoto, setIsResizingPhoto] = useState(false);

  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setRendered(true);
      setDragOffsetX(0);
      const id = requestAnimationFrame(() => {
        requestAnimationFrame(() => setVisible(true));
      });
      return () => cancelAnimationFrame(id);
    } else {
      setVisible(false);
      const timer = setTimeout(() => setRendered(false), 280);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen && !isEditProfileOpen) return;
    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
    };
  }, [isOpen, isEditProfileOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const openProfileEditor = () => {
    onRequireAdmin(
      data.language === "hindi"
        ? "प्रोफ़ाइल बदलने के लिए एडमिन पिन डालें"
        : "Profile edit karne ke liye Admin PIN daalein",
      () => {
        setOwnerNameInput(data.profile.ownerName);
        setBusinessNameInput(data.profile.businessName ?? "");
        setMobileInput(data.profile.mobile ?? "");
        setPhotoInput(data.profile.photoDataUrl);
        setProfileError("");
        setIsEditProfileOpen(true);
      }
    );
  };

  const handlePhotoSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setIsResizingPhoto(true);
    setProfileError("");
    try {
      const resized = await resizeProfilePhoto(file, 256);
      setPhotoInput(resized);
    } catch {
      setProfileError(
        data.language === "hindi"
          ? "फ़ोटो लोड नहीं हो सकी, कृपया दूसरी इमेज चुनें।"
          : "Photo load nahi ho payi, doosri image chunein."
      );
    } finally {
      setIsResizingPhoto(false);
    }
  };

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedOwner = ownerNameInput.trim();
    if (!trimmedOwner) {
      setProfileError(
        data.language === "hindi"
          ? "मालिक का नाम ज़रूरी है।"
          : "Owner name zaroori hai."
      );
      return;
    }

    onUpdateProfile({
      ownerName: trimmedOwner,
      businessName: businessNameInput.trim() || undefined,
      mobile: mobileInput.trim() || undefined,
      photoDataUrl: photoInput,
      updatedAt: new Date().toISOString(),
    });
    setIsEditProfileOpen(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches?.[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
    setDragOffsetX(0);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const t = e.touches?.[0];
    if (!touchStartRef.current || !t) return;
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    if (dx < 0 && Math.abs(dx) > Math.abs(dy)) {
      setDragOffsetX(Math.max(dx, -260));
    }
  };

  const handleTouchEnd = () => {
    if (dragOffsetX < -70) {
      onClose();
    }
    setDragOffsetX(0);
    touchStartRef.current = null;
  };

  if (!rendered && !isEditProfileOpen) return null;

  const isHindi = data.language === "hindi";

  return (
    <>
      {rendered && (
        <div className="fixed inset-0 z-50 flex">
          {/* Dimmed backdrop */}
          <div
            onClick={onClose}
            className={`fixed inset-0 bg-black/60 backdrop-blur-[2px] transition-opacity duration-300 ${
              visible ? "opacity-100" : "opacity-0"
            }`}
          />

          {/* Slide-in Drawer */}
          <aside
            aria-label="Settings and Profile Menu"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            style={{
              transform: visible
                ? `translateX(${dragOffsetX}px)`
                : "translateX(-100%)",
            }}
            className="h-glass-modal relative z-10 flex h-full w-[88vw] max-w-[360px] flex-col border-r border-[var(--h-border)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          >
            {/* Top Profile Banner */}
            <div className="border-b border-[var(--h-border)] p-4 pt-5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3">
                  {data.profile.photoDataUrl ? (
                    <img
                      src={data.profile.photoDataUrl}
                      alt={data.profile.ownerName}
                      className="h-14 w-14 shrink-0 rounded-2xl border border-[var(--h-border-strong)] object-cover shadow-sm"
                    />
                  ) : (
                    <div className="h-accent-btn flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-xl font-black">
                      {data.profile.ownerName.charAt(0).toUpperCase()}
                    </div>
                  )}

                  <div className="min-w-0">
                    <p className="truncate text-base font-extrabold text-[var(--h-text)]">
                      {data.profile.ownerName}
                    </p>
                    <p className="truncate text-xs font-semibold text-[var(--h-accent-text)]">
                      {data.profile.businessName ||
                        (isHindi ? "बिज़नेस नाम जोड़ें" : "Business name add karein")}
                    </p>
                    {data.profile.mobile && (
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[var(--h-muted)]">
                        <Phone className="h-3 w-3" />
                        {data.profile.mobile}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Menu band karein"
                  className="h-subtle flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-[var(--h-text-2)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={openProfileEditor}
                className="h-subtle mt-3.5 flex h-10 w-full items-center justify-center gap-2 rounded-xl border text-xs font-bold text-[var(--h-text)] transition active:scale-[0.98]"
              >
                <Pencil className="h-3.5 w-3.5 text-[var(--h-accent-text)]" />
                {isHindi
                  ? "प्रोफ़ाइल बदलें (Admin PIN)"
                  : "Edit Profile (Admin PIN)"}
              </button>
            </div>

            {/* Scrollable Settings Options */}
            <div className="flex-1 overflow-y-auto px-3.5 pb-8 pt-4">
              <SettingsTab
                data={data}
                onImportData={onImportData}
                onClearAll={onClearAll}
                onUpdateSecurity={onUpdateSecurity}
                onSetLanguage={onSetLanguage}
                onSetReminderTime={onSetReminderTime}
                onSetTheme={onSetTheme}
                onRequireAdmin={onRequireAdmin}
                isAdminUnlocked={isAdminUnlocked}
                adminSecondsLeft={adminSecondsLeft}
                onLockAdminNow={onLockAdminNow}
                onLockAppNow={() => {
                  onClose();
                  onLockAppNow();
                }}
                cloudUser={cloudUser}
                syncStatus={syncStatus}
                isPasswordRecovery={isPasswordRecovery}
                onSyncNow={onSyncNow}
                onClearPasswordRecovery={onClearPasswordRecovery}
                planSummary={planSummary}
                onRefreshPlan={onRefreshPlan}
                onLoggedOut={onLoggedOut}
                isPwaInstalled={isPwaInstalled}
                onInstallApp={onInstallApp}
              />
            </div>
          </aside>
        </div>
      )}

      {/* Edit Admin Profile Modal */}
      {isEditProfileOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setIsEditProfileOpen(false)}
        >
          <form
            onSubmit={handleProfileSave}
            onClick={(e) => e.stopPropagation()}
            className="h-glass-modal h-animate-modal max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl p-5 pb-7 sm:rounded-3xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[var(--h-text)]">
                {isHindi ? "एडमिन / मालिक प्रोफ़ाइल" : "Admin / Owner Profile"}
              </h3>
              <button
                type="button"
                onClick={() => setIsEditProfileOpen(false)}
                className="h-subtle flex h-10 w-10 items-center justify-center rounded-xl border text-[var(--h-text-2)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Profile Photo Picker */}
            <div className="h-subtle mb-4 flex flex-col items-center gap-3 rounded-2xl border p-4">
              {photoInput ? (
                <img
                  src={photoInput}
                  alt="Profile preview"
                  className="h-20 w-20 rounded-2xl border border-[var(--h-border-strong)] object-cover"
                />
              ) : (
                <div className="h-accent-btn flex h-20 w-20 items-center justify-center rounded-2xl text-2xl font-black">
                  {(ownerNameInput || data.profile.ownerName)
                    .charAt(0)
                    .toUpperCase()}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={isResizingPhoto}
                  onClick={() => galleryInputRef.current?.click()}
                  className="h-subtle flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold text-[var(--h-text)]"
                >
                  <ImageIcon className="h-3.5 w-3.5 text-[var(--h-accent-text)]" />
                  {isHindi ? "गैलरी" : "Gallery"}
                </button>

                <button
                  type="button"
                  disabled={isResizingPhoto}
                  onClick={() => cameraInputRef.current?.click()}
                  className="h-subtle flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold text-[var(--h-text)]"
                >
                  <Camera className="h-3.5 w-3.5 text-[var(--h-info-text)]" />
                  {isHindi ? "कैमरा" : "Camera"}
                </button>

                {photoInput && (
                  <button
                    type="button"
                    onClick={() => setPhotoInput(undefined)}
                    style={{
                      backgroundColor: "var(--h-danger-soft)",
                      borderColor: "var(--h-danger-border)",
                      color: "var(--h-danger-text)",
                    }}
                    className="flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {isHindi ? "हटाएं" : "Remove"}
                  </button>
                )}
              </div>

              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoSelected}
                className="hidden"
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="user"
                onChange={handlePhotoSelected}
                className="hidden"
              />
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--h-text-2)]">
                  {isHindi ? "मालिक का नाम *" : "Owner Name *"}
                </label>
                <input
                  type="text"
                  value={ownerNameInput}
                  onChange={(e) => {
                    setOwnerNameInput(e.target.value);
                    setProfileError("");
                  }}
                  placeholder="Jaise: Deepak Pradhan"
                  maxLength={60}
                  className="h-input w-full rounded-xl px-3.5 py-3 text-sm font-semibold focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--h-text-2)]">
                  {isHindi ? "बिज़नेस / दुकान का नाम" : "Business Name"}
                </label>
                <input
                  type="text"
                  value={businessNameInput}
                  onChange={(e) => setBusinessNameInput(e.target.value)}
                  placeholder="Jaise: Pradhan Traders"
                  maxLength={80}
                  className="h-input w-full rounded-xl px-3.5 py-3 text-sm focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--h-text-2)]">
                  {isHindi ? "मोबाइल नंबर" : "Mobile Number"}
                </label>
                <input
                  type="tel"
                  inputMode="tel"
                  value={mobileInput}
                  onChange={(e) => setMobileInput(e.target.value)}
                  placeholder="9876543210"
                  maxLength={20}
                  className="h-input w-full rounded-xl px-3.5 py-3 text-sm focus:outline-none"
                />
              </div>
            </div>

            {profileError && (
              <p className="mt-3 text-xs font-semibold text-[var(--h-danger-text)]">
                {profileError}
              </p>
            )}

            <button
              type="submit"
              disabled={isResizingPhoto}
              className="h-accent-btn mt-5 flex h-12 w-full items-center justify-center rounded-2xl text-base font-extrabold transition active:scale-95 disabled:opacity-50"
            >
              {isResizingPhoto
                ? "Processing..."
                : isHindi
                ? "प्रोफ़ाइल सेव करें"
                : "Profile Save Karein"}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
