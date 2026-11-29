# Hisaab — Attendance & Kharcha Tracker

A simple, free, mobile-first PWA built with **Next.js** and **Tailwind CSS** using Hinglish labels, a clean dark theme, and Indian Rupee (`₹`) formatting.

- **No login, no server, no paid services** — everything stays in your browser (`localStorage`) and works offline.
- **Tab 1: Attendance** — Monthly calendar with color-coded Present, Half Day (`0.5`), Absent, Leave, and Holiday/Week Off, quick `"Aaj ki Attendance"` button, optional daily notes, monthly totals, and month navigation.
- **Tab 2: Kharcha** — Add/edit/delete expenses (`Khana`, `Petrol`, `Ghar`, `Bills`, `Shopping`, `Medical`, `Other`), date-grouped list, SVG category pie chart, and optional monthly budget with crossed-limit warning.
- **Tab 3: Settings** — Export/import full JSON backups, export any selected month as an Excel-ready CSV, and clear all data with confirmation.

---

## Run Locally

### Prerequisites
- **Node.js 18+** (LTS recommended) and `npm`

### Steps

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run in development mode:
   ```bash
   npm run dev
   ```
   Or build and run in production mode (also enables the offline PWA Service Worker locally):
   ```bash
   npm run build
   npm run start
   ```

3. Open in your browser:
   ```text
   http://localhost:3000
   ```

---

## Deploy on Vercel (Free)

### Option A: Deploy via GitHub + Vercel Dashboard
1. Push this folder to a GitHub repository.
2. Go to [vercel.com](https://vercel.com) and sign in with GitHub.
3. Click **Add New → Project** and select your repository.
4. Keep the default Next.js settings (no environment variables needed) and click **Deploy**.

### Option B: Deploy via Vercel CLI
1. Install the Vercel CLI globally:
   ```bash
   npm i -g vercel
   ```
2. Inside the project folder, run:
   ```bash
   vercel
   ```
3. Follow the prompts to deploy. Once live, run `vercel --prod` for the production URL.

---

## Add to Android Home Screen (PWA)

1. Open your deployed Vercel URL in **Google Chrome** on Android.
2. Tap the **⋮** menu (top right).
3. Tap **Add to Home screen** or **Install app**.
4. Open **Hisaab** from your home screen — it launches full-screen and works offline!
