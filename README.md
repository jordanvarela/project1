# Waterlog — hydration, history & daily planner

A mobile-friendly React app for tracking water, reviewing hydration history and weekly progress, and managing categorized daily tasks. It includes a dark theme, browser hydration reminders, and optional accounts with Supabase for syncing data across devices.

## Run locally

Requirements: Node.js 18 or newer.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Run `npm run build` to create a production build.

## Demo mode

Without Supabase credentials the app works immediately in demo mode and saves data in this browser's local storage. Demo data does not sync across browsers or devices.

## Enable accounts and cross-device sync

1. Create a Supabase project.
2. In its SQL editor, run [`supabase/migrations/202611140001_initial.sql`](supabase/migrations/202611140001_initial.sql).
3. Copy `.env.example` to `.env.local` and add your project's URL and anon/public key.
4. Restart the Vite dev server. The app will show account creation and sign-in; Supabase Auth manages passwords and sessions.

Never put a Supabase service-role key in the browser app. The anon key is designed for client use; row-level security in the migration restricts every record to its owner.

## Features

- Touch-friendly, responsive app layout with mobile bottom navigation
- Daily water goal, quick-add servings, custom intake, and drink history
- Seven-day intake chart, per-day history, weekly average, and goal consistency
- Daily todo list with Personal, Health, Work, Errands, and Other categories
- Persistent dark/light mode
- Optional browser notifications at a chosen interval (while the app is open and permitted by the browser)
- Supabase email/password accounts, database persistence, and cross-device sync
- Local-only demo mode when Supabase is not configured

## Reminders and deployment notes

Browser reminders require notification permission and the app to remain open; browsers generally suspend page timers when the app is closed or in the background. Reliable background/push reminders require a service worker plus a push service and server-side scheduling, which this starter does not configure.

To deploy, build with `npm run build`, host the generated `dist/` directory, and configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as build-time environment variables. Configure your deployed URL in Supabase Auth's allowed redirect URLs. This is a responsive web app; it can be installed as a PWA in a later step, but is not a native iOS/Android binary.
