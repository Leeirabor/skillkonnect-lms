# SkillKonnect soft-launch checklist

Target: self-paced soft launch on Sunday 24 January 2027. Flutterwave stays in TEST mode. Paid checkout stays closed until live verification and legal sign-off.

## Automated checks

```bash
npm test
npm run lint
npx tsc --noEmit
npm run build
```

## Seven core learner journeys

Use a local or preview database. Do not switch Flutterwave keys to live.

1. **Sign-up and auth**
   - Register with email and password, confirm the email, log out and log back in.
   - Request a password reset and set a new password.
   - If Google OAuth keys are set, sign up and sign in with Google.

2. **NDPA guardian consent (13–17)**
   - Register a learner aged 13–17 with guardian details.
   - Confirm the learner can browse and watch free previews only.
   - Confirm the WhatsApp community link is hidden.
   - Confirm the guardian email, then enrol in Helpdesk 101.
   - Withdraw or revoke consent and confirm study locks again.
   - For an unconfirmed teen older than 14 days, confirm the account is deleted.

3. **Free enrolment**
   - Enrol in Helpdesk 101 and Cyber 101.
   - Open a lesson, mark progress, and resume with Continue learning.
   - Pass a quiz. Fail a quiz three times and confirm the 24-hour lock.
   - Confirm paid courses show that checkout is closed while `PAID_CHECKOUT_ENABLED` is not `true`.

4. **Paid checkout and subscription** (only after `PAID_CHECKOUT_ENABLED=true`, still with TEST keys)
   - Buy Job-Ready IT Support or Security Ready.
   - Confirm the learner pays the course price plus 7.5% VAT only.
   - Confirm webhook verification enrols the learner once.
   - Buy a monthly or annual subscription and confirm it covers Leenkonnect-owned courses only.

5. **Refund**
   - As admin, refund an eligible TEST payment.
   - Confirm the full amount including VAT is refunded, enrolment is revoked, and any instructor ledger row is reversed.

6. **Instructor payout**
   - Confirm an outside-instructor sale records the 70% share as pending for 7 days after payment confirmation.
   - Confirm a refund inside that window reverses the pending payout entry.
   - Confirm admin payout requires a verified bank account and at least ₦5,000 eligible, and deducts the transfer fee.

7. **Certificate and QR verification**
   - Complete a free course at 70% or above.
   - Download the PDF, open `/verify/<id>`, and scan the QR.
   - Hide the certificate and confirm the public page no longer shows the learner name.
   - Revoke a certificate and confirm the public page shows revoked status only.

## Catalogue and Phase 2

- Public catalogue: Helpdesk 101, Cyber 101, Job-Ready IT Support, Security Ready.
- Demo courses and demo cohorts stay archived or cancelled.
- Cohort pages stay hidden while `COHORTS_ENABLED` is not `true`.
