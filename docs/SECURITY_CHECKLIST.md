# Security checklist — Lombard Odier

Owned by the Security Agent.

## Authentication

- [x] Passwords subject to strength validator (`passwordRule` in
      `src/utils/validators.js`): ≥ 8 chars, uppercase + number + symbol.
- [x] Authentication via Supabase Auth — passwords hashed with bcrypt at
      Supabase, never stored client-side in plaintext.
- [x] Sessions persisted via `AsyncStorage` adapter; auto-refresh enabled.
- [x] `signOut` clears the Supabase session and the local mock session.
- [ ] Email confirmation **enabled** in production (Supabase dashboard).
- [ ] (Optional) MFA enabled in Supabase Auth for admins.

## Authorization

- [x] Row Level Security enabled on every table holding client data
      (`profiles`, `accounts`, `transactions`, `kyc_documents`, `audit_logs`).
- [x] `public.is_admin()` security-definer function used instead of trusting
      JWT claims directly.
- [x] Clients cannot self-promote to admin — `profiles_self_update` policy
      enforces `WITH CHECK (id = auth.uid() AND role = 'user')`.
- [x] Money movement only through `admin_send_funds` RPC (server-side
      validation + row lock + audit log).
- [x] KYC status changes only through `admin_set_kyc` RPC.
- [x] Storage `kyc` bucket policies scope reads / writes to the user's own
      folder; admins get the full bucket.

## Data integrity

- [x] Monetary fields stored as `numeric(18,2)` — no floats.
- [x] `amount` constrained to `> 0` at the table level.
- [x] `(user_id, account_type)` uniqueness prevents duplicate Savings/Current/
      Offshore rows.
- [x] Transaction `balance_after` written atomically in the same RPC as the
      balance update.

## Client-side hardening

- [x] No secrets in `app.json`; all sensitive config sourced from
      `EXPO_PUBLIC_*` env vars (Supabase anon key is safe to ship — RLS is the
      gate).
- [x] `.env` ignored by git.
- [x] Form inputs validated with Yup before submission; server still enforces
      its own validation via RPCs and constraints.
- [x] `react-native-url-polyfill/auto` imported before `@supabase/supabase-js`
      to satisfy URL parsing on RN.
- [ ] In a customer release, strip the mock seed dataset behind a build flag
      (currently retained for the demo APK).

## Audit + monitoring

- [x] All admin actions (`admin_send_funds`, `admin_set_kyc`) write to
      `public.audit_logs` with `actor_id`, `target_user_id`, `payload`.
- [ ] Configure Supabase log drains to your SIEM (optional, paid).
- [ ] Alert on > N failed sign-ins per minute (Supabase dashboard →
      *Logs & Analytics*).

## Backup + recovery

- [ ] Daily backups verified by performing a test restore quarterly.
- [ ] Documented recovery time objective for the Supabase project.
- [ ] Documented process for revoking and rotating the anon key.
