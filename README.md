# Allin — your all-in-one life planner

A responsive React workspace combining hydration tracking, daily checklists, and ten flexible planning areas. Use it as a starter to collect tasks, dates, and notes for everyday life.

## Run locally

Requires Node.js 18+.

```bash
npm install
npm run dev
```

Run `npm run build` for a production build.

## The all-in-one hub

- **Life Admin:** bills, documents, renewals, appointments, reminders
- **Student Hub:** classes, homework/assignments, notes, study sessions, group work
- **Home Manager:** chores, repairs, household spending, shared shopping
- **Local Day Planner:** events, restaurants, transit plans, maps/places, bookings
- **Freelancer Desk:** leads, projects, proposals, contracts, invoices, tax tasks
- **Meal & Grocery Planner:** recipes, pantry, meal plans, groceries
- **Personal Finance Coach:** budgets, subscriptions, savings goals, bills
- **Wellness Routine:** sleep, movement, meals, mood, habits
- **Trip Organizer:** itinerary, bookings, packing, maps/places, shared expenses
- **Creator Studio:** ideas, scripts, posts, publishing checklists, analytics notes

Each area supports a type, title, optional date, notes/details, search, completion checkoff, and deletion. Homework is also available as a category in the daily checklist. This provides a useful foundation; it does not yet include live maps, bookings, bank or bill integrations, team sharing, automatic syllabus imports, recipe recommendations, or social analytics integrations.

## Wellness features

- Water log, customizable daily target, weekly chart and history
- Workout check-off, categorized tasks, rotating health facts, and hydration safety guidance
- Optional age, height, and weight profile with a clearly labeled rough adult weight-based starting estimate
- Light/dark theme and browser hydration reminders while the app is open

Hydration estimates are not medical advice, and needs vary by person and circumstance. The app does not set an upper drinking quota or encourage forcing water. Follow clinician guidance, particularly with heart or kidney conditions or fluid restrictions.

## Local storage and account sync

Without Supabase credentials, data is stored in this browser only. To sync across devices:

1. Create a Supabase project.
2. Run migrations in order: `supabase/migrations/202611140001_initial.sql`, `supabase/migrations/202611140002_profile_workouts.sql`, and `supabase/migrations/202611140003_all_in_one_planner.sql`.
3. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Restart the Vite server and create/sign into an account.

Never put a service-role key in the browser app. Row-level security policies restrict synced records to their owner. Browser reminders require notification permission and the app to remain open; background push is not configured.
