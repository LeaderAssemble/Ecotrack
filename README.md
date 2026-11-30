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

### Vercel deployment

PGlite is local-development only. Vercel serverless instances do not share its
filesystem, so it cannot reliably persist accounts or sessions. The app rejects
PGlite at runtime on Vercel and `/api/health` reports
`persistent_database_required` until a persistent database is configured.
Connect a PostgreSQL provider, set `DB_PROVIDER=postgres`, and configure
`DATABASE_URL` (or the provider's `POSTGRES_URL` / `POSTGRES_URL_NON_POOLING`)
in Vercel project settings. Remove `PGLITE_DATA_DIR`:

```env
DB_PROVIDER=postgres
DATABASE_URL=<persistent PostgreSQL connection string>
```

Before deploying, pull the production environment locally and apply the checked-in
schema migrations:

```bash
vercel env pull .env.production.local --environment=production
npx drizzle-kit migrate
```

Keep `.env.production.local` private and out of source control. After deployment,
verify `https://your-domain/api/health`, then sign in and confirm the dashboard
loads.

### Password recovery email

Password reset links are sent to the email address on the user's EcoTrack
account. Production currently needs a configured sender; without one, the
forgot-password form reports that email delivery is unavailable. To send from a
dedicated Gmail account:

1. Enable 2-Step Verification on that Gmail account and create a Google
   **App Password**. Use the App Password, never the regular Gmail password.
2. In Vercel project **Settings → Environment Variables**, add these for
   **Production**:

   ```env
   EMAIL_PROVIDER=smtp
   APP_BASE_URL=https://ecotrack-smoky.vercel.app
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER=<sender Gmail address>
   SMTP_PASS=<16-character Gmail App Password>
   SMTP_FROM=EcoTrack <sender Gmail address>
   ```

3. Redeploy after saving the variables. Request a reset for the same email
   address used to sign in, check its inbox and spam folder, and follow the
   one-hour link. After setting a new password, sign in with that same email and
   the new password.

Reset requests are limited to one email per account per minute. Repeated
requests receive the same generic response to avoid exposing whether an
account exists.

Never put the App Password in source control or share it in chat. The SMTP
credentials belong only to EcoTrack's sender account; they are not user
credentials. Reset links are sent to each user's registered email address,
regardless of provider, and users never need to connect their Gmail account.

### EcoSaathi chatbot

The bilingual chatbot is available throughout the app and answers locally by
default. To enable OpenAI or Anthropic responses, configure `OPENAI_API_KEY` or
`ANTHROPIC_API_KEY` as a server-only Vercel environment variable. When enabled,
recent chat messages and the signed-in user's current totals are sent to that
provider; the widget discloses this. Never use a `NEXT_PUBLIC_` key.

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
