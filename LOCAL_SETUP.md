# EcoTrack — Local Machine Setup Guide (Hinglish mein)

> **Pehli baat:** Live demo ke liye kuch install karne ki zaroorat NAHI hai —
> sirf deployed preview link browser mein kholo. Ye guide tab hai jab aapko
> **apne computer pe** code chalana ho (college demo / development ke liye).

---

## Step 0 — Node.js install karo (ek hi baar)

| Kya | Kahan se | Check command |
|---|---|---|
| **Node.js 20 LTS** | https://nodejs.org (LTS button) | `node -v` → `v20.x.x` |

> Database ke liye Docker ya PostgreSQL alag se install karne ki zaroorat nahi. App local embedded PostgreSQL-compatible database khud start karta hai.

---

## Step 1 — Project folder mein jaao

```bash
cd ecotrack        # jahan aapne project download/unzip kiya hai
```

## Step 2 — Dependencies install karo

```bash
npm install
```

## Step 3 — Environment file banao (optional)

```bash
# Windows (PowerShell):
copy .env.example .env

# Mac / Linux:
cp .env.example .env
```

Default `DB_PROVIDER=pglite` rehne do. Database aur tables app ke first startup par automatically create honge.
`EMAIL_PROVIDER=console` local reset flow ke liye hai: registered email dene par page par one-time reset link dikhega. Link 60 minutes mein expire hota hai aur ek baar hi use ho sakta hai.

Real email bhejne ke liye `.env` mein ye set karo (SMTP provider se credentials lo; normal email password use mat karo):

```env
EMAIL_PROVIDER=smtp
APP_BASE_URL=https://your-app-domain.example
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-smtp-username
SMTP_PASS=your-smtp-password
SMTP_FROM=EcoTrack <noreply@example.com>
```

In secrets ko commit/share mat karo. SMTP mode mein sent reset links page par expose nahi hote.

## Step 4 — App chalao 🚀

```bash
npm run dev
```

Ab browser mein kholo: **http://localhost:3000**

> ⭐ **Demo dekhne ke liye:** welcome page pe **"Try demo account"** dabao —
> 135 sample activities ke saath poora dashboard khul jayega. Koi signup nahi chahiye.

---

## ❌ Agar load nahi ho raha — error ke hisaab se fix:

| Error / Symptom | Fix |
|---|---|
| Browser: "This site can't be reached" | `npm run dev` terminal mein CHAL raha hai? Terminal band mat karo. |
| `EADDRINUSE: port 3000` | Koi aur app 3000 pe hai → `npm run dev -- -p 3001` → phir `localhost:3001` kholo |
| `Module not found: ...` | `rm -rf node_modules package-lock.json && npm install` (Windows PowerShell: `Remove-Item -Recurse -Force node_modules, package-lock.json; npm install`) |
| `npm : command not found` | Node.js install nahi hua → Step 0. Install ke baad **terminal restart** karo |
| Page khulta hai par login/demo fail | `DB_PROVIDER=pglite` `.env` mein set hai? Terminal logs mein startup/database error check karo. |

## Kab tak kya chalta rahega?

- `npm run dev` → jab tak terminal open hai (band kiya = app band)
- Next time sirf `npm run dev` chalao; local database automatically reuse hota hai.

## Production mode locally

```bash
npm run build
npm start        # PostgreSQL config chahiye: DB_PROVIDER=postgres + DATABASE_URL
```

## Android APK (optional)

README.md ka **section 6** dekho — Capacitor commands (Android Studio + JDK 17 chahiye).
