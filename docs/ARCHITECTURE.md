# Architecture — Lombard Odier Private Banking

> Multi-agent build, reviewed and signed off by the Senior Architect Agent.
> Sign-off date: **2026-05-25**.

This document records the design decisions made by each specialised agent, the
Senior Architect's review of those decisions, and the resulting system shape.
It is meant to be read alongside [README.md](../README.md) and
[supabase/README.md](../supabase/README.md).

---

## 1. Agent responsibilities and outputs

| Agent | Owned in this repo | Output |
| ----- | ------------------ | ------ |
| **Senior Architect** | This document; gate-keeps every other agent's PR. | Approval log in §6. |
| **Frontend UI Agent** | `src/components/`, `src/screens/`, `src/theme/`, `src/navigation/`. | Responsive premium fintech UI for Android / iOS / Web. |
| **Supabase Backend Agent** | `src/services/supabase.js`, `src/services/supabaseApi.js`, `supabase/schema.sql`. | Supabase client, RPC façade, schema with RLS and triggers. |
| **Database Architect Agent** | `supabase/schema.sql`. | Postgres tables, enums, indexes, RPC functions, storage policies. |
| **Security Agent** | RLS policies, `is_admin()` helper, password validators, `docs/SECURITY_CHECKLIST.md`. | Authorization model, hardening checklist. |
| **DevOps Agent** | `app.json`, `eas.json`, `.env.example`, `package.json`, `docs/PRODUCTION_CHECKLIST.md`. | Expo + EAS configuration, environment management, build pipeline. |
| **QA Testing Agent** | `docs/QA_CHECKLIST.md`. | Smoke / regression matrix for manual verification on the three platforms. |

---

## 2. Layered diagram

```
┌──────────────────────────────────────────────────────────┐
│  Screens (Home, Accounts, Transactions, KYC, Admin …)    │  Frontend UI Agent
├──────────────────────────────────────────────────────────┤
│  Navigation (AuthNavigator / UserNavigator / AdminNav.)  │
├──────────────────────────────────────────────────────────┤
│  Context (AuthContext, UserContext, ThemeContext)        │
├──────────────────────────────────────────────────────────┤
│  Services (mockApi  ◄──fallback──┐    supabaseApi ◄─────┐│  Backend + DB Agent
│                                  │                      ││
│                                  ▼                      ▼│
│                    AsyncStorage seed       Supabase JS    │
│                                              ↓            │
│                              ┌─────────────────────────┐  │
│                              │ Supabase Postgres + RLS │  │  Security Agent
│                              │ + Storage (kyc bucket)   │  │
│                              └─────────────────────────┘  │
├──────────────────────────────────────────────────────────┤
│  Build / deploy: Expo SDK 56 + EAS profiles              │  DevOps Agent
└──────────────────────────────────────────────────────────┘
```

Every screen depends only on the context layer. The context layer chooses
Supabase or the mock fallback based on `supabaseEnabled` (presence of
`EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`). This means the
UI is backend-agnostic and the app can be demoed offline without ceremony.

---

## 3. Data model (Postgres)

```
auth.users (Supabase managed)
   └─▶ trigger handle_new_user
          ├─▶ public.profiles (1:1, role/full_name/email/phone/kyc_*)
          └─▶ public.accounts × 3   (Savings, Current, Offshore)

public.profiles ─┬─▶ public.accounts        (1:N, unique (user_id, type))
                 ├─▶ public.transactions    (N, indexed by user_id + created_at)
                 ├─▶ public.kyc_documents   (N, indexed by status)
                 └─▶ public.audit_logs      (as actor_id or target_user_id)
```

Enums: `user_role`, `account_type`, `account_status`, `transaction_type`,
`kyc_status`.

Atomic operations go through security-definer RPCs to avoid race conditions:

- `admin_send_funds(user, account_type, amount, …)` — locks the target account
  row, updates its balance, inserts a `transactions` row, writes an audit log.
- `admin_set_kyc(user, status, notes, level)` — updates the profile,
  back-fills all pending `kyc_documents` rows, writes an audit log.

---

## 4. Authorization model

The Security Agent's RLS rules (in `supabase/schema.sql`):

| Table | Client policy | Admin policy |
| ----- | ------------- | ------------ |
| `profiles` | SELECT/UPDATE own row; cannot self-promote to admin (WITH CHECK enforces `role = 'user'`). | Full SELECT/UPDATE. |
| `accounts` | SELECT own rows; no writes. | Full SELECT + INSERT/UPDATE/DELETE. |
| `transactions` | SELECT own rows; no writes. | Full SELECT + writes (RPC preferred). |
| `kyc_documents` | SELECT own rows; INSERT with `status='pending'` and `user_id=auth.uid()`. | Full SELECT + UPDATE for review. |
| `audit_logs` | None. | SELECT + INSERT. |
| `storage.objects (kyc bucket)` | SELECT/INSERT under `kyc/{auth.uid()}/…`. | Full access. |

Admin is checked via the `public.is_admin()` security-definer helper, so a JWT
that *claims* `role=admin` without a matching profile row gains nothing.

---

## 5. Multi-account semantics

Each client owns three accounts in strict order:

1. **Savings** — base currency (default INR)
2. **Current** — base currency
3. **Offshore** — typically USD

Total portfolio displays sum by currency, never across (no FX assumption).
The admin onshore-assets metric explicitly excludes Offshore for the same reason.

---

## 6. Senior Architect review log

### ✅ Approved
- **Backend-agnostic context layer.** Screens consume `useAuth()`/`useBank()`
  without knowing whether data came from Supabase or the seed. This makes the
  demo APK + production builds share a single code path. *Approved.*
- **RPC-only money movement.** All balance changes go through
  `admin_send_funds`, which holds a row-level lock and writes the audit log
  atomically. Approved over client-side balance arithmetic.
- **`handle_new_user` trigger** auto-provisions the three accounts on sign-up.
  Avoids a race where the client lands on Home before its accounts exist.
- **`is_admin()` security-definer helper** breaks the recursive RLS check
  that would otherwise occur when `profiles` policies reference `profiles`.
  Approved.
- **KYC bucket policies** scope each user to `kyc/{auth.uid()}/…`, preventing
  one client from listing another's documents even by guessing paths.
- **Mobile-first single codebase.** `react-native-web` plus the existing
  responsive flex layouts cover Android / iOS / Web without a parallel
  marketing-site implementation.

### 🟡 Approved with monitoring
- **Mock fallback ships in the production bundle.** Required for the demo
  APK use case. Mitigation: when Supabase env vars are present, the mock seed
  is never written to AsyncStorage on a fresh install, and `AuthContext` only
  honours mock sessions when `session.source !== 'supabase'`. Re-audit before
  cutting a customer-facing GA build — at that point we may want to strip the
  fallback behind a build-time flag.
- **Currency handling on the admin dashboard** displays *onshore* totals
  (Savings + Current) only. Acceptable for v1; revisit when FX feed exists.

### 🟥 Out of scope for v1 (tracked for v1.1)
- Multi-currency aggregation with FX feed.
- Real-time updates via Supabase Realtime channels (currently we hydrate on
  pull-to-refresh, on auth state change, and after every admin write).
- Push notifications for new disbursements / KYC decisions.
- 2FA / WebAuthn — flagged in `kyc.security.twoFactorEnabled` but not yet
  enforced at the auth provider.
- Internationalization (currently `en-IN` and `en-US` formatters only).

### Deployment readiness
- ✅ Folder structure scalable, no circular imports.
- ✅ All screens consume contexts; no screen calls Supabase directly except
  the KYC admin viewer (for signed URL generation, which is intentional).
- ✅ Validators present for every form (login, signup, send-money, add-user,
  kyc).
- ✅ Loading + error + empty states present on every screen.
- ✅ EAS Build configured.
- ✅ `.env.example` documents required env vars.
- ✅ `supabase/schema.sql` is idempotent — safe to re-run.

**Verdict:** Ready for internal MVP deployment. Production GA gated on the
items in §6 "Out of scope" above and on a successful run through
`docs/QA_CHECKLIST.md` and `docs/SECURITY_CHECKLIST.md`.

— Senior Architect Agent
