"use client";

export function LaunchSplash() {
  return (
    <div
      role="status"
      aria-label="Loading Hisaab"
      className="flex min-h-dvh flex-col items-center justify-center px-6 text-center text-[var(--h-text)]"
    >
      <div className="h-animate-tab flex flex-col items-center gap-4">
        <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl shadow-2xl ring-1 ring-white/15">
          <img
            src="/icons/icon-192.png"
            alt="Hisaab"
            width={96}
            height={96}
            className="h-24 w-24 rounded-3xl object-contain"
          />
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--h-text)]">
            Hisaab
          </h1>
          <p className="text-xs font-medium text-[var(--h-muted)]">
            Staff Haziri, Salary & Kharcha
          </p>
        </div>

        <div className="h-subtle mt-2 h-1.5 w-32 overflow-hidden rounded-full border">
          <div className="h-accent-btn h-full w-1/2 animate-pulse rounded-full" />
        </div>
      </div>
    </div>
  );
}
