# QA checklist — Lombard Odier

Owned by the QA Testing Agent. Run end-to-end on Android, iOS, and Web before
every release.

## Authentication

- [ ] Sign-in screen rejects invalid email format.
- [ ] Sign-in screen rejects empty password.
- [ ] Bad credentials show the "Invalid credentials" banner.
- [ ] Sign-up enforces matching password + confirm password.
- [ ] Sign-up enforces strong password rule (uppercase, number, symbol, 8+ chars).
- [ ] Successful sign-in routes admins to Admin tabs, clients to User tabs.
- [ ] "Remember Me" persists the session across an app restart.
- [ ] Logout clears the session and returns to the Sign-in screen.
- [ ] Forgot-password issues a temporary OTP (mock) or sends a real email (Supabase).

## Client — Home

- [ ] Greeting shows the user's first name.
- [ ] Total portfolio displays one row per currency.
- [ ] Eye toggle hides / reveals the balance.
- [ ] KYC banner is yellow when pending, green when verified, red when rejected.
- [ ] Tapping the KYC banner navigates to the KYC screen.
- [ ] Three account cards (Savings / Current / Offshore) render with the
      expected currency (INR / INR / USD by default).
- [ ] Quick action "Statements" routes to Transactions.
- [ ] Quick action "Accounts" routes to Accounts.
- [ ] Pull-to-refresh re-hydrates from Supabase (or replays the seed) without
      duplicating rows.
- [ ] Frozen accounts surface the red banner and disable the Send action.

## Client — Accounts

- [ ] All three account cards render with masked account numbers.
- [ ] Selecting an account updates the statement panel below.
- [ ] Cards carousel pages horizontally on small viewports.
- [ ] Freeze / unfreeze card flips the status pill instantly.

## Client — Transactions

- [ ] Direction filter (All / Credits / Debits) narrows the list.
- [ ] Account filter (All / Savings / Current / Offshore) narrows the list.
- [ ] Free-text search matches description, reference, counterparty, notes.
- [ ] Empty state appears when filters return zero rows.

## Client — KYC

- [ ] Document type chips toggle correctly.
- [ ] Picker requests media permission on first use.
- [ ] Upload progress disables the button until the upload completes.
- [ ] On success, the document appears in "Submitted documents" with status
      "Pending review".
- [ ] Profile KYC status flips to "Pending" after first upload.

## Client — Profile

- [ ] Avatar shows the user's initials.
- [ ] KYC summary shows the same status as the Home banner.
- [ ] "Manage KYC documents" navigates to the KYC screen.
- [ ] Dark-mode toggle swaps colours immediately and persists across restarts.
- [ ] Logout confirmation dialog appears, and confirming returns to Sign-in.

## Admin — Dashboard

- [ ] Metrics row shows onshore assets, active users, pending KYC, today's volume.
- [ ] Pending-KYC tile turns amber when count > 0.
- [ ] Search bar narrows the client list.
- [ ] Tapping a client opens the client detail screen.

## Admin — Send Money

- [ ] Recipient search filters the chip list.
- [ ] Selecting a client and Savings / Current / Offshore updates the preview
      card with the matching balance.
- [ ] Amount validates > 0.
- [ ] Confirming a disbursement returns a receipt with description, notes,
      reference, account type, timestamp, amount.
- [ ] Recipient's Home / Accounts / Transactions reflect the new balance on
      pull-to-refresh.
- [ ] Audit log row appears in Supabase `audit_logs` table.

## Admin — KYC Verification

- [ ] Tabs filter clients by Pending / Verified / Rejected / All.
- [ ] Tapping a client highlights their card and reveals their documents.
- [ ] "View" opens a signed URL in the browser (Supabase) or alerts the local
      URI (mock).
- [ ] Approve / Reject / Mark Pending each persist the new status, write an
      audit log, and update the client's Home banner.
- [ ] Reviewer notes round-trip into the audit log payload.

## Admin — Logs

- [ ] Filter chips (All / Credits / Debits / High Value / Today) all work.
- [ ] Search bar matches client name, reference, counterparty, category.
- [ ] Filtered-volume card updates as filters change.

## Admin — Onboard Client (mock mode only)

- [ ] Required fields are validated.
- [ ] Duplicate email or phone is rejected.
- [ ] On success, the new client is provisioned with Savings + Current + Offshore.
- [ ] Returning to Dashboard shows the new client.

## Cross-platform

- [ ] Web build renders without horizontal scroll on a 1280×800 viewport.
- [ ] Mobile (≤ 414 px) renders without text clipping.
- [ ] Bottom tabs are reachable on tall iPhones (Dynamic Island).
- [ ] Status bar contrast is correct on both themes.

## Performance

- [ ] First meaningful paint < 2.5 s on a mid-range Android device.
- [ ] No console warnings about reanimated worklets.
- [ ] No "Cannot update during render" warnings.
