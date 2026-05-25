# Production checklist — Lombard Odier

Owned by the DevOps Agent, signed off by the Senior Architect.

## Configuration

- [ ] `app.json` — `name`, `slug`, `version`, `android.package`, and
      `extra.eas.projectId` match the production Expo project.
- [ ] `app.json` — bundle identifier and android package match Apple / Play
      store listings.
- [ ] App icons (`./assets/icon.png`, adaptive icon set, favicon) are the
      brand-approved Lombard Odier assets.
- [ ] `expo-splash-screen` configured with brand splash.
- [ ] `.env` provides production `EXPO_PUBLIC_SUPABASE_URL` and
      `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
- [ ] `EXPO_PUBLIC_SUPABASE_KYC_BUCKET` (if non-default) is set.

## Supabase

- [ ] `supabase/schema.sql` applied to the production project.
- [ ] `kyc` storage bucket exists, **public = false**.
- [ ] Storage policies installed (run the storage policy block at the bottom of
      `schema.sql` after creating the bucket).
- [ ] First admin promoted via SQL (`update profiles set role='admin' where email = …`).
- [ ] Email confirmation enabled in *Auth → Providers → Email* (recommended for
      production).
- [ ] Auth rate limiting reviewed (Supabase dashboard → *Auth → Rate Limits*).
- [ ] Database backups enabled (default in paid tiers).

## Build pipeline

- [ ] `npm install` runs cleanly with no peer-dep warnings.
- [ ] `npx expo prebuild --clean` succeeds locally (for native builds).
- [ ] `npx eas build --platform android --profile production` succeeds.
- [ ] `npx eas build --platform ios --profile production` succeeds (requires
      Apple Developer credentials).
- [ ] Web export `npx expo export --platform web` succeeds and the output in
      `dist/` is deployed to the chosen host (Vercel, Cloudflare Pages, etc.).
- [ ] App store screenshots updated to reflect the three-account portfolio UI.

## Runtime

- [ ] App launches on Android Pixel 6 emulator (cold start under 2.5 s).
- [ ] App launches on iOS iPhone 15 simulator.
- [ ] Web build runs in Chrome / Safari / Firefox without console errors.
- [ ] Pull-to-refresh on Home re-hydrates from Supabase.
- [ ] Sign-up + email confirmation round-trips (production).
- [ ] Admin can sign in and see all clients; client can only see themselves
      (verify by switching accounts).
- [ ] Sentry / Crashlytics (optional) wired and receiving events.

## Compliance & operational

- [ ] Privacy policy URL added to App Store / Play Store listing.
- [ ] App Store data-collection disclosures match what the app actually sends
      (Supabase only — no third-party analytics by default).
- [ ] Internal runbook documents how to rotate the Supabase anon key.
- [ ] On-call rota covers Supabase project ownership.
