# Lombard Odier — Premium Private Banking

A production-ready Expo React Native banking application with admin treasury
controls, three-account client portfolios (Savings / Current / Offshore),
JWT-backed authentication via Supabase, KYC document upload + verification,
and an offline AsyncStorage fallback for demo builds.

Runs on **Android, iOS, and Web** from a single responsive UI.

---

## Quick start

```bash
npm install
cp .env.example .env          # fill EXPO_PUBLIC_SUPABASE_* if you want live backend
npx expo start --clear
```

- Press `a` (Android), `i` (iOS), or `w` (web) to launch the chosen target.
- Without Supabase credentials the app runs against a seeded AsyncStorage
  dataset — useful for screenshots, demo APKs, and offline work.
- With Supabase credentials, the same UI talks to a real Postgres backend with
  Row Level Security, auth, and storage. See [supabase/README.md](supabase/README.md).

### Seeded demo logins (offline mode only)

| Role   | Email                       | Password    |
| ------ | --------------------------- | ----------- |
| Admin  | admin@lombard.com           | Admin@123   |
| Client | jean.marc@lombard.com       | Client@123  |
| Client | helene.portales@lombard.com | Client@123  |
| Client | pierre.lullin@lombard.com   | Client@123  |
| Client | sophie.saussure@lombard.com | Client@123  |
| Client | marc.antoine@lombard.com    | Client@123  |

---

## What's inside

### Client experience
- **Home** — total portfolio across currencies, KYC status banner, three account
  cards, quick actions, recent activity.
- **Accounts** — Savings / Current / Offshore cards with per-account statements
  and card freeze controls.
- **Transactions** — filterable ledger (direction + account type + free text).
- **Profile** — KYC summary, security toggles, theme preferences, logout.
- **KYC** — upload PAN / Aadhaar / passport / address proof; track per-document
  status.

### Admin (treasury operator) experience
- **Dashboard** — onshore asset totals, active user count, pending KYC count,
  today's transaction volume, client search.
- **Send Money** — pick a client, choose Savings / Current / Offshore, attach
  description + notes + reference; atomic server-side disbursement when
  Supabase is enabled (`admin_send_funds` RPC).
- **KYC** — review uploaded documents, approve / reject / re-queue, attach
  reviewer notes.
- **Logs** — global ledger across all clients with filters by direction, size,
  date.
- **Onboard Client** — manual client creation (mock mode); in Supabase mode
  clients sign themselves up and the database trigger provisions their accounts.

### Architecture
- Expo SDK 56, React Native 0.85, React 19.
- Single JavaScript codebase serves native + web via `react-native-web`.
- Theme system with light + dark modes and a Playfair/Inter type pair.
- Navigation: `@react-navigation/native-stack` for stacks, `bottom-tabs` for
  the main tab bars.
- Yup form validation, `react-native-reanimated` for entry animations,
  `expo-haptics` for premium tactile feedback.
- Supabase JS client v2 with AsyncStorage session persistence and
  `react-native-url-polyfill` for RN compatibility.
- All money is stored as `numeric(18,2)` in Postgres — never floats.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full multi-agent build
narrative and the Senior Architect's sign-off review.

---

## Project layout

```
.
├── App.js                       # font loading + provider tree
├── app.json                     # Expo configuration (icons, permissions)
├── eas.json                     # EAS Build profiles
├── .env.example                 # Supabase env vars template
├── supabase/
│   ├── schema.sql               # tables, RLS, triggers, RPCs, storage policies
│   └── README.md                # Supabase setup walkthrough
├── docs/
│   ├── ARCHITECTURE.md          # multi-agent design + Senior Architect review
│   ├── PRODUCTION_CHECKLIST.md  # release-readiness checklist
│   ├── SECURITY_CHECKLIST.md    # security checklist signed off by Security Agent
│   └── QA_CHECKLIST.md          # smoke + regression checklist for QA Agent
└── src/
    ├── components/              # shared UI primitives (Button, Card, AccountCard, …)
    ├── context/
    │   ├── AuthContext.js       # supabase + mock dual-mode authentication
    │   └── UserContext.js       # bank state hydration + admin actions
    ├── navigation/
    │   ├── AppNavigator.js      # root switch: loading | auth | role-based stack
    │   ├── AuthNavigator.js     # Login / SignUp / Reset
    │   ├── UserNavigator.js     # client bottom tabs + KYC stack
    │   └── AdminNavigator.js    # admin bottom tabs + UserDetail/AddUser stack
    ├── screens/
    │   ├── auth/                # LoginScreen, SignUpScreen, ResetPasswordScreen
    │   ├── user/                # HomeScreen, AccountsScreen, TransactionsScreen,
    │   │                        # KycScreen, ProfileScreen
    │   └── admin/               # AdminDashboard, SendMoneyScreen, KycVerificationScreen,
    │                            # TransactionLogsScreen, UserDetailScreen, AddUserScreen,
    │                            # AdminProfileScreen
    ├── services/
    │   ├── supabase.js          # Supabase client (lazy, opt-in via env)
    │   ├── supabaseApi.js       # auth, accounts, transactions, KYC helpers
    │   ├── mockApi.js           # offline seed dataset + builders + RPC equivalents
    │   └── storage.js           # AsyncStorage helpers
    ├── theme/                   # colors, spacing, typography, ThemeContext
    └── utils/                   # formatters + Yup validators
```

---

## Building APKs

```bash
npx eas build --platform android --profile preview     # internal APK
npx eas build --platform android --profile production  # production AAB
```

EAS profiles are pre-configured in `eas.json`. Update `app.json` `extra.eas.projectId`
to your own project before running the production profile.

---

## Stack

| Concern        | Choice                                                         |
| -------------- | -------------------------------------------------------------- |
| Mobile + web   | Expo SDK 56, React Native 0.85, React 19, react-native-web    |
| Navigation     | React Navigation 7 (native-stack + bottom-tabs)               |
| State          | React Context (AuthContext, UserContext, ThemeContext)        |
| Forms          | React state + Yup schemas                                     |
| Animation      | react-native-reanimated 4                                     |
| Backend        | Supabase (Postgres + Auth + Storage) with RLS                 |
| Auth           | Supabase Auth (email + password, JWT)                         |
| File uploads   | expo-image-picker -> Supabase Storage `kyc` bucket            |
| Offline demo   | @react-native-async-storage/async-storage                     |
| Build / deploy | EAS Build (`eas.json`)                                        |

---

## License

Proprietary — internal demo for the Lombard Odier banking experience.
