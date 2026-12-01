# Quotation email update — local test instructions

Based on the guest quotation update and the later `quotes.js` diagnostic file. This is an incremental update, not a full project. Keep existing database, encryption key, guest limits and environment settings. Back up your current files before replacing them.

1. Extract this ZIP into the existing project root (where `server.js` is), keeping the `public/` folder paths. Replace only the included files. Do not copy any credentials into the archive or GitHub.
2. In your existing `.env`, retain `QUOTES_EMAIL` (the actual monitored laboratory mailbox) and all other working settings. Add the following for testing on your PC:

   ```env
   QUOTES_APP_URL=http://localhost:3000
   ```

   Use your actual local port if different. If omitted, the app uses the Render-provided `RENDER_EXTERNAL_URL`, or localhost in development. For Render set `QUOTES_APP_URL` to the real HTTPS origin of the deployed app, without a path, query or fragment. A malformed/missing production origin falls back to manual case review instructions in the email; it does not disable quote submissions. A localhost email link works only on the computer running the local server.
3. Restart the server (`Ctrl+C`, then `npm start`). Refresh the browser. Submit a fresh guest or registered dentist test quotation using fictional information and non-patient images. Both images remain mandatory. The gold buttons and guest verification flow are unchanged.
4. The lab receives a branded email at `QUOTES_EMAIL` with the reference, source, professional contact details and GDC review status. The gold button opens the exact case after administrator authentication. The other button creates an email reply addressed to the dentist. The mail transport also sets Reply-To to the dentist's verified email for lab notifications; the dentist confirmation uses the quotation mailbox as Reply-To. Existing unrelated emails retain their old Reply-To behaviour.
5. Verify the administrator view displays the entire form, original and generated images. Clinical fields, patient/case reference, and the photos are NOT copied to the email. Verify a guest or signed-out browser opening the link cannot see the case until signing in as the dedicated administrator. An expired/deleted case cannot be retrieved. Send the price list and quotation manually; no PDF is bundled or sent automatically.
6. Repeat as a registered dentist, check both inboxes and confirm you can reply. If the email link is missing or incorrectly targets localhost after deployment, check `QUOTES_APP_URL`. Previously submitted cases do not trigger a new email on installation. Email delivery/retry limitations from the original pilot still apply.

Tests: `node test-quotes.js` (requires project dependencies installed) and `node test-quote-email-link.js`. Both passed in the development container using simulated database/email and simulated browser session/API respectively; JavaScript syntax checks passed. Live Resend, Neon, native applications, visual rendering and delivery/link handling in email clients remain unverified. No patient-data approval is implied. Continue synthetic-only testing pending privacy/security governance review. The updated privacy notice describes the professional contact information in laboratory emails. Keep the original README-QUOTATIONS.md for remaining setup and pilot limitations, but this note supersedes its description of email content.
