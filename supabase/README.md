# Supabase setup — Lombard Odier

The mobile app talks to Supabase when both env vars below are present at build time.
Without them, the app falls back to a fully offline AsyncStorage seed (useful for
demos and Expo Go builds where you don't want to wire a backend).

## 1. Create a Supabase project

1. Sign in to https://supabase.com/dashboard and create a new project.
2. Note the **Project URL** and the **anon public key** from *Settings → API*.
3. Copy `.env.example` (project root) to `.env.local` and fill in:

   ```bash
   EXPO_PUBLIC_SUPABASE_URL="https://YOUR-PROJECT.supabase.co"
   EXPO_PUBLIC_SUPABASE_KEY="sb_publishable_..."     # or EXPO_PUBLIC_SUPABASE_ANON_KEY
   ```

   These vars are read at JS-bundle time by Expo — restart `expo start --clear`
   after editing.

## 2. Apply the schema

Open the SQL editor in the Supabase dashboard and paste `supabase/schema.sql`.
Run it once. It is idempotent — safe to re-run after edits.

It creates: `profiles`, `accounts`, `transactions`, `kyc_documents`,
`audit_logs`, enums, RLS policies, two security-definer RPCs
(`admin_send_funds`, `admin_set_kyc`), and a trigger on `auth.users` that
auto-provisions a profile + three accounts (Savings/Current/Offshore) for every
new sign-up.

## 3. Create the KYC storage bucket

In the Supabase dashboard → *Storage* → **New bucket**:

- name: `kyc`
- public: **off**

The `schema.sql` script already installs the storage policies that limit each
authenticated user to their own `kyc/{user_id}/...` folder while admins have
full access.

## 4. Promote your first admin

Sign up through the mobile app with the email you want to use as treasury
operator. Then in the Supabase SQL editor:

```sql
update public.profiles
   set role = 'admin', kyc_status = 'verified', full_name = 'Treasury Control Desk'
 where email = 'admin@lombard.com';
```

The app re-fetches the profile on next sign-in and routes the user to the admin
navigator automatically.

## 5. Local testing

```bash
npm install
npx expo start --clear
```

If the env vars are missing the app logs `[supabase] disabled — using offline
seed` once at boot, and the existing AsyncStorage demo continues to work
unchanged. Set the env vars and reload to switch to live data.
