# Smile Labs Digital — consolidated full web project

This archive combines the full guest quotation project, the subsequent quotation email update (including the startup diagnostics), and the verification code junk/spam reminders. The email update supersedes the original quotation guide's email-content description. No credentials, local account data, or installed dependencies are included.

## Local setup
1. Back up your working project. Extract this archive into a separate folder, and open the `Smile-Labs-2.0-main` folder in VS Code.
2. Copy your existing working `.env` file privately into this folder beside `server.js`. Keep the existing encryption key and session secret; do not regenerate them. Use your existing separate test database. Keep `.env` out of GitHub.
3. Ensure `QUOTES_APP_URL=http://localhost:3000` is present (adjust the port if necessary). Preserve your other quotation settings.
4. Stop the old server with Ctrl+C. Run `npm ci` and `npm start` in the new folder using a supported Node.js version (Node 24 recommended).
5. Open the local URL, refresh, and test both guest and registered dentist quotations using non-patient images and fictional information only.

The laboratory notification includes professional contact details and an authenticated link to the complete case, not the photographs or clinical details as email attachments. A localhost link works only on the machine running the local server. For deployment, configure the live HTTPS origin in `QUOTES_APP_URL` and retain all existing secrets and database settings.

Read `README-QUOTATIONS.md` and `README-QUOTATION-EMAIL.md` for detailed configuration and pilot limitations. This is the full GitHub web/backend project, not a native Android or iOS build. No live deployment or patient-data approval is implied.

**Latest change:** See `README-SIMPLIFIED-QUOTES.md` for the simplified form and current verification status. Earlier form descriptions are superseded.

**Change 2:** See `README-QUOTE-REWARDS.md` for +5 preview credits per new eligible registered-dentist quotation and testing instructions.
