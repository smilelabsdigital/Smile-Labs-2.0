# Change 2 — quotation preview rewards

Includes Change 1 (simplified quotation forms). Based on the latest user-supplied GitHub archive, not an earlier PDF attachment branch.

## Reward rules
- Each successfully saved new quotation by a verified registered dentist with a finite preview allowance adds 5 lifetime preview credits. This includes registered dentists awaiting GDC approval, and whitening, missing-teeth and makeover quotations where available.
- The existing base allowances (10 initially, 30 after manual approval), used count, and guest allowance are unchanged. Guests and unlimited administrator/test accounts do not receive bonuses. Existing quotations do not receive retrospective rewards.
- A signed preview ticket can earn the reward only once. Retrying an existing submission, including after a lost response, cannot grant a second reward. No bonus is granted for a rejected or unsaved request. A successfully saved case earns the reward even if email delivery fails. Existing daily submission limits still apply.
- The quotation and reward ledger entry are written in the same atomic PostgreSQL statement. The `smile_labs_quote_rewards` table is created automatically at startup and loaded into the existing single-service account model. It stores only quotation ID, account ID and credit amount, not images or clinical details. Deleting or expiring the quotation does not revoke earned credits; deleting the account deletes its ledger entries as well. Use a single application instance per database, as required by the original account persistence model.
- Dashboard, result CTAs, quotation form, successful submission message, and confirmation email reflect the bonus. The server returns the refreshed account allowance on successful submission.

## Local testing first
1. Back up your working app. Extract the full ZIP and open the inner project folder in VS Code.
2. Copy your existing `.env` privately and use a separate Neon test database, not the live production database. Retain the relevant test secrets and quote settings; no new environment variables are required. Set `QUOTES_APP_URL=http://localhost:3000` for local testing.
3. Stop the previous local server. Run `npm.cmd ci` followed by `npm.cmd start` (Windows PowerShell).
4. Sign in as a normal verified registered dentist, not an unlimited admin tester. Note available credits. Generate a preview with a synthetic/non-patient photograph, then submit the simplified quotation. Check that the remaining count increases by 5 relative to the count immediately after generating the preview. Check the reward notice and confirmation email. Restart/sign in again and confirm the balance persists. Repeat with a guest: no bonus should be granted. Use fictional case details throughout.
5. Only after local acceptance, deploy the modified files (preserving folder structure) to GitHub/Render. The new table requires ordinary table-creation permission in Neon; no manual schema changes are intended. Back up before production deployment.

## Verification
JavaScript syntax, the existing simulated quote/SQL/email tests (extended for reward accounting, retries, restart, case/account deletion and failed submissions), simulated browser navigation/CTA tests, and `verify-prompts.js` passed locally. These tests mock database and email calls; actual Neon transactions, live browser visuals, end-to-end email delivery, and local/production operation have not been verified here. The old `test-prompts.js` has a pre-existing outdated HTML assertion and still fails. The original clinical data pilot limitations and privacy arrangements remain unchanged; this is not a production compliance approval.
