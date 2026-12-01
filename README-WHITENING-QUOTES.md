# Teeth whitening quotation update

Based on Smile-Labs-Digital-Full-Updated.zip, retaining its quotation emails, guest verification and junk/spam reminders. All three preview tools now offer quotations for eligible guests and registered dentists when the existing quotation configuration is enabled.

For whitening the two existing gold CTAs read “Request a Whitening Quote”. The form asks which arch (Upper, Lower, Upper and lower, Please advise) for a whitening tray / laboratory enquiry. The selected AI preview shade (A2, B1 or 0M1) is bound to the signed generation ticket, not accepted from editable form data. It is illustrative only. Both original and generated photographs remain mandatory. Crown/bridge forms and existing cases are unchanged; no database migration or new environment variable is needed. The lab notification identifies a whitening enquiry and links to the secure admin view; photos and clinical fields are not sent as email attachments. Pricing is manual.

## Local testing
Back up your project, extract the full ZIP and copy your existing .env securely. Alternatively, replace only the matching files from the incremental ZIP. In PowerShell run `npm.cmd ci` if setting up a fresh folder and `npm.cmd start`. Refresh the browser (Ctrl+F5) and generate a NEW whitening preview using a non-patient image. The old preview will not have a whitening quotation ticket. Test both guest and dentist requests and check admin review and emails. Use a separate test database where possible. The existing pilot is for fictional cases and non-patient images only until privacy/security review.

## Verification
Node syntax checks, prompt verification, offline quote integration (real installed Sharp 0.34.1, simulated database and email), simulated browser CTA/form switching and secure email link tests passed. Live browser layout, Resend, Neon, OpenAI and native apps have not been tested. No native binaries are included. The existing lockfile is unchanged.
