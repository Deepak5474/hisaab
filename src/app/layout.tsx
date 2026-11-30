import type { Metadata, Viewport } from "next";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hisaab — Attendance & Kharcha",
  description:
    "Staff haziri, salary, advance aur rozana kharcha hisab — bina internet bhi chale.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Hisaab",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { url: "/icons/icon.svg", type: "image/svg+xml" },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#020617",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

const THEME_INIT_SCRIPT = `(function(){try{window.__hisaabInstallPrompt=null;window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__hisaabInstallPrompt=e;window.dispatchEvent(new Event("hisaab-pwa-prompt"));});var raw=localStorage.getItem("hisaab_app_data_v1");if(!raw)return;var d=JSON.parse(raw);var allowed={"dark_green":1,"light":1,"royal_blue":1,"kesariya":1,"ios_glass":1};if(d&&d.theme&&allowed[d.theme]){document.documentElement.setAttribute("data-theme",d.theme);}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark_green" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="antialiased">
        <ServiceWorkerRegister />
        {children}
      </body>
    </html>
  );
}
