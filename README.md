# Waterlog — hydration, history & daily planner

A mobile-friendly React app for tracking water, reviewing hydration history and weekly progress, and managing categorized daily tasks. Includes a workout checkmark, optional wellness profile, dark theme, browser hydration reminders, and optional Supabase accounts for syncing data across devices.

## Run locally

Requirements: Node.js 18 or newer.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Run `npm run build` to create a production build.

## Demo mode

Without Supabase credentials the app works in demo mode and saves data in this browser's local storage. Demo data does not sync across browsers or devices.

## Enable accounts and cross-device sync

1. Create a Supabase project.
2. In its SQL editor, run both migrations in order: `supabase/migrations/202611140001_initial.sql`, then `supabase/migrations/202611140002_profile_workouts.sql`.
3. Copy `.env.example` to `.env.local` and add your project's URL and anon/public key.
4. Restart the Vite dev server. The app will show account creation and sign-in; Supabase Auth manages passwords and sessions.

Never put a Supabase service-role key in the browser app. The anon key is designed for client use; row-level security in the migrations restricts records to their owner.

## Features

- Touch-friendly, responsive layout with mobile bottom navigation
- Daily water goal, quick-add servings, custom intake, and drink history
- Seven-day intake chart, history, weekly average, and goal consistency
- Daily todo list with Personal, Health, Work, Errands, and Other categories
- Daily workout checkmark
- Optional age, height, and weight profile with a clearly labeled rough weight-based hydration starting estimate
- Health facts and a prominent safety note about avoiding excessive/rapid water intake
- Persistent dark/light mode
- Optional browser reminders while the app is open and notifications are permitted
- Supabase email/password accounts, database persistence, and cross-device sync
- Local-only demo mode without Supabase

## Hydration estimate and safety

The optional estimate uses approximately 30 ml per kg of body weight as a rough starting point for adults, rounded to the nearest 50 ml. It is not a clinical recommendation or a precise calculation. Height is saved for reference but is not used to imply an exact fluid requirement. Age and body size alone cannot determine a person's needs; food, activity, climate, pregnancy, health conditions, and clinician instructions matter. The app does not calculate an estimate for users under 18. Consult a healthcare professional for individual guidance, especially with kidney or heart conditions or prescribed fluid limits.

The app intentionally does not set an upper drinking quota or encourage users to force fluids. Drinking excessive amounts quickly can be dangerous. Severe headache, vomiting, confusion, or seizures after heavy water intake require urgent medical attention.

## Reminders and deployment notes

Browser reminders require notification permission and the app to remain open; browsers may suspend timers in the background. Reliable background/push reminders need a service worker, push service, and server-side scheduling, which this starter does not configure.

To deploy, build with `npm run build`, host the generated `dist/` directory, and configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as build-time environment variables. Configure your deployed URL in Supabase Auth's allowed redirect URLs. This is a responsive web app, not a native iOS/Android binary.
