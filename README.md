# EcoTrack — Personal Carbon Footprint Assessment System

A polished, **bilingual (English + हिंदी)**, end-to-end functional prototype for a college project: log daily activities, see real calculations in **kg CO₂e**, analyse trends, follow personalised recommendations, set a carbon budget, and earn badges from real actions.

> ⚠️ This is an **estimation prototype**, not a certified environmental audit. Factors marked *illustrative* must be verified against authoritative regional sources before real use. See `src/lib/factors.ts`.

## Live demo

- **Deployed app:** https://ecotrack-smoky.vercel.app
- **GitHub repository:** https://github.com/LeaderAssemble/Ecotrack
- Open the app and choose **Try demo account** to explore the sample dashboard.

---

## 1. Feature checklist

| Area | Status |
|---|---|
| Welcome / onboarding screen | ✅ |
| Sign up / Login / Forgot password / Profile / Logout | ✅ (session auth, salted+hashed passwords) |
| Demo account with labelled sample data | ✅ `Try demo account` on welcome screen |
| Dashboard: today/month/avg, prev-period Δ, goal progress | ✅ |
| Category breakdown (transport, electricity, food, shopping) | ✅ |
| Charts: daily area, weekly bars, category doughnut (Recharts) | ✅ |
| Add / Edit / Delete activities (+confirmation) | ✅ |
| Sandbox carbon calculator with live factor & source display | ✅ |
| History: search, category + date filters, pagination, CSV export | ✅ |
| Analytics: day/week/month/year filters, comparisons, empty states | ✅ |
| Recommendation engine: prioritised by biggest categories, mark done, tracked progress | ✅ |
| Goals: monthly carbon budget, streak, real-action badges | ✅ |
| Hindi + English everywhere, instant switch, persisted | ✅ central dictionaries `src/i18n/` |
| About & methodology page, visible assumptions | ✅ |
| Unit tests for the calculation engine | ✅ `src/lib/carbon-engine.test.ts` |
| Desktop collapsible sidebar / mobile bottom nav | ✅ |

## 2. Tech stack

Next.js (App Router) · TypeScript · Tailwind CSS · Recharts · Drizzle ORM · PostgreSQL · Lucide icons · Vitest.

## 3. Run the web app

```bash
npm install
cp .env.example .env        # optional; local embedded DB is the default
npm run dev                 # http://localhost:3000
```

Local development uses an embedded, persistent PostgreSQL-compatible database (PGlite), so Docker and a separate database server are not required. Its data is stored under the current user's local application data directory.

To use an external PostgreSQL server instead, set `DB_PROVIDER=postgres` and configure `DATABASE_URL`, then create/update the schema with:

```bash
npx drizzle-kit push
```

Password resets work locally with a development-only reset link preview. For real email delivery, set `EMAIL_PROVIDER=smtp`, `APP_BASE_URL`, and the SMTP settings shown in `.env.example`.

Production: configure `DB_PROVIDER=postgres` and `DATABASE_URL`, then run:

```bash
npm run build && npm start
```

Tests: `npx vitest run`.

## 4. Data & auth layer (PostgreSQL-compatible, Firebase-ready)

The brief suggested Firebase; this build ships a **working PostgreSQL session-auth layer** with the same data shapes. Local development uses embedded PGlite with the same Drizzle schema, while production can use PostgreSQL. Passwords are salted scrypt hashes, sessions are httpOnly cookies, and every query is scoped to the signed-in user — a user can only read/write their own records.

The local database schema is applied automatically at startup from the checked-in migrations. To use external PostgreSQL, set `DB_PROVIDER=postgres` and `DATABASE_URL`, then run:

```bash
npx drizzle-kit push
```

Security model, expressed as Firebase-style rules for whoever swaps in Firestore:

```
match /users/{uid} {
  allow read, write: if request.auth != null && request.auth.uid == uid;
  match /activities/{id}      { allow read, write: if request.auth.uid == uid; }
  match /completedRecommendations/{id} { allow read, write: if request.auth.uid == uid; }
  match /goals/{id}           { allow read, write: if request.auth.uid == uid; }
}
```

To use real Firebase, implement `src/lib/auth.ts` and the `src/db` access layer against Firebase SDK (see `.env.example`).

## 5. Calculation methodology

Core: **CO₂e = quantity × emission factor**, stored per activity with factor, method and source.

- **Transport**: distance × per-passenger-km factor. Fuel-based alternative: `fuel = distance ÷ mileage`, `CO₂e = fuel × per-litre factor` — a trip never uses both at once. Walking/cycling = zero operational emissions (lifecycle excluded).
- **Electricity**: kWh × grid factor (0.708 kg/kWh, CEA-based *illustrative*), optional LPG, divided across household occupants to avoid double-counting.
- **Food**: rough per-day diet estimates — clearly labelled, never precise measurements.
- **Shopping**: per-item embodied estimates; spend-based entries are explicitly rough.

All factors live in one configurable file: `src/lib/factors.ts`.

## 6. Android build (Capacitor)

The web app is Capacitor-compatible (static-friendly Next output). Exact commands:

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npx next build                       # build web assets
npx cap init EcoTrack com.example.ecotrack --web-dir .next
npx cap add android                  # generates android/ (needs Android SDK + JDK 17)
npx cap sync android                 # copy web assets into the native project
npx cap open android                 # open in Android Studio
# In Android Studio: Run on emulator/device, or
# Build > Build Bundle(s)/APK(s) > Build APK(s) for a debug APK
```

Requirements: Android Studio + Android SDK (API 24+) and JDK 17. The `android/` folder is generated by Capacitor on a machine with the SDK; the sandbox used for this build has no Android SDK, so generation is done locally with the commands above. The web version stays independently runnable.

## 7. Project structure

```
src/
  app/(public)/        welcome, login, signup, forgot-password, reset-password
  app/(app)/           dashboard, activities, calculator, analytics,
                       recommendations, goals, profile, about
  app/api/             auth, activities CRUD, stats, recommendations, profile, export, health
  components/          shell, ui primitives, charts, activity form
  db/                  Drizzle schema + client
  i18n/                en.ts / hi.ts dictionaries + provider
  lib/                 factors, carbon-engine (pure), recommendations,
                       auth (sessions/scrypt), demo-seed, use-user hooks
```

## 8. Limitations

- Illustrative emission factors pending authoritative verification.
- Development exposes a reset-link preview in the forgot-password flow; production email delivery needs valid SMTP credentials.
- Food/spend models are rough estimates by design.
- APK not generated in this environment (no Android SDK) — commands above produce it locally.
