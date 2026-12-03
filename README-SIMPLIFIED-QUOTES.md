# Simplified quotation form — change 1
Base: user-supplied Smile-Labs-2.0-main (3).zip, commit ce409988e4a4cb83d60dd20b576bd93401c377e1.

- Restoration enquiries require restoration type and material, with one optional details box (1,000 characters). No separate case reference, tooth numbers or units.
- Whitening enquiries show only the optional details box; type and signed preview shade are recorded automatically. No arch question.
- Guest professional contact fields, email verification, professional declaration, image-sharing permission, both images, signed preview ticket, encryption, notifications and admin access remain in place. Existing encrypted records and database schema are unchanged; the administrator can still see legacy fields where present.
- The supplied GitHub archive does not contain the separate PDF-attachment update. This change does not add it or modify existing email routing.
- This document supersedes earlier form descriptions. Use non-patient photographs and fictional case details; this update is not a privacy/security approval.

## Local test
Extract the full ZIP into a separate folder, privately copy the working .env (keep the same encryption key for existing records; preferably use a test database), stop the old server, then run `npm.cmd ci` and `npm.cmd start`. Refresh localhost with Ctrl+F5. Generate a new non-patient preview and test a guest quotation and a dentist quotation, then verify administrator access and the confirmation emails. Test whitening separately.

## Verification in this environment
Node syntax, actual HTML field checks, simulated browser navigation/quote CTA tests and existing prompt verification passed. Quotation integration test passed with simulated SQL/email and a test double for Sharp. The npm dependency cache was incomplete, so real Sharp, live browser appearance, Neon and Resend were not tested here. No live deployment was performed.
