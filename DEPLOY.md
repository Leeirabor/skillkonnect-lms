# Deploy SkillKonnect on Render

SkillKonnect runs as a Next.js Node web service on Render with PostgreSQL for persistent data. The existing Render service is connected to the GitHub repository and auto-deploys from `main`.

## Render web service

Use these settings for the existing web service:

| Setting | Value |
| --- | --- |
| Runtime | Node |
| Build command | `npm ci && npm run build` |
| Start command | `npx next start -H 0.0.0.0 -p $PORT` |
| Health check path | `/` |
| Deploy branch | `main` |

Render provides the `PORT` value. The application must bind to `0.0.0.0`.


## Environment variables

Set variables in the Render service's **Environment** page. Never commit real keys or paste them into source files.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Persistent PostgreSQL connection string. Required in production. |
| `MIGRATION_DATABASE_URL` | Dedicated database-owner connection string used only by production schema migrations. Required in production; keep `DATABASE_URL` restricted for normal application access. |
| `APP_URL` | Public application origin, without a trailing slash (for example, `https://skillkonnect.onrender.com`). |
| `FLW_SECRET_KEY` | Flutterwave API secret. Use a test key during testing. |
| `FLW_SECRET_HASH` | The webhook secret hash configured in Flutterwave Dashboard. This is not the API secret key. |
| `FLW_MARKETPLACE_APPROVED` | Keep `false` until Flutterwave has approved SkillKonnect as a marketplace and confirmed automatic settlement for collection subaccounts. Set `true` only after written approval. |
| `INSTRUCTOR_PAYOUT_MODE` | Keep `ledger` (default). Outside-instructor sales go to the payout ledger and are paid to the instructor bank account 7 days after the sale is confirmed, once an admin approves. A refund inside that window cancels the pending payout entry. Set `split` only to re-enable the dormant Flutterwave automatic split. |
| `PAID_CHECKOUT_ENABLED` | Keep `false` until Flutterwave live verification and legal sign-off. Free courses stay open. |
| `COHORTS_ENABLED` | Keep `false` until Phase 2. |
| `RESEND_API_KEY` | Optional email delivery key. |
| `RESEND_FROM` | Optional verified sender address for Resend. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Optional image and media storage. |
| `VIDEO_PROVIDER`, `BUNNY_STREAM_API_KEY`, `BUNNY_LIBRARY_ID`, `BUNNY_TOKEN_KEY` | Optional Bunny Stream video configuration. |

Paystack and PayScrow variables are legacy/dormant. They are not active checkout options. Flutterwave is the only active payment provider.

## Database migrations

The build command runs `npm run build`, which executes the Next.js production build and then `scripts/migrate.mjs`. In production, the migration runner requires `MIGRATION_DATABASE_URL` and uses that dedicated database-owner connection to apply SQL files and record them in `schema_migrations`. The runtime application continues to use the restricted `DATABASE_URL`. Locally, the migration runner may fall back to `DATABASE_URL`. It uses an advisory lock to prevent two builds from applying the same migration simultaneously.

Keep migrations additive. Do not edit a migration that has already been applied to the production database; add a new numbered migration instead.

Before a production deployment, confirm both `DATABASE_URL` and `MIGRATION_DATABASE_URL` are set, that the migration credential belongs to the correct Supabase project, and that Render can reach the database during the build. Back up the database before applying schema changes.

## Flutterwave checkout

The active checkout uses Flutterwave hosted payments. Configure this webhook in Flutterwave Dashboard:

`https://YOUR-DOMAIN/api/flutterwave/webhook`

Learners return to:

`https://YOUR-DOMAIN/checkout/success?reference=...`

The application validates the webhook hash and independently verifies each transaction with Flutterwave before granting access. A browser redirect by itself does not confirm payment.

Use Flutterwave test credentials for end-to-end testing. Confirm that both `FLW_SECRET_KEY` and `FLW_SECRET_HASH` belong to the same test account. Do not replace them with live credentials until the owner approves launch.

## Instructor payouts

The approved launch process is the payout ledger:

- Learner payments, including outside-instructor course sales, settle to SkillKonnect through Flutterwave.
- The instructor's 70% share of the price before VAT is recorded in `instructor_earnings`.
- Earnings become eligible 7 days after the sale is confirmed.
- A refund inside that 7-day window cancels the pending payout entry.
- An administrator pays eligible balances of at least ₦5,000 to the instructor's verified Nigerian bank account. The Flutterwave transfer fee is deducted from the instructor share.
- Checkout sends Flutterwave the exact course or subscription total, which is the price plus VAT. The hosted payment request does not add a fee markup. In Flutterwave Dashboard, open Settings → Business preference → Fee Settings and leave **charge my customers** off so SkillKonnect bears the collection fee.

The Flutterwave automatic checkout split from the earlier marketplace work remains in the code. It stays switched off unless `INSTRUCTOR_PAYOUT_MODE=split` and `FLW_MARKETPLACE_APPROVED=true`. Do not delete that path.

Keep Flutterwave keys in TEST mode until the owner approves live keys. The learner pays the course or subscription price plus VAT only. SkillKonnect bears Flutterwave collection fees.

## Launch checklist

- [ ] Confirm the production database is backed up and migrations are applied.
- [ ] Confirm all required environment variables are set in Render.
- [ ] Confirm Flutterwave test checkout, webhook verification and payment fulfilment.
- [ ] Keep `PAID_CHECKOUT_ENABLED=false` until Flutterwave live verification and legal sign-off.
- [ ] Keep `INSTRUCTOR_PAYOUT_MODE=ledger` and `FLW_MARKETPLACE_APPROVED=false`.
- [ ] Keep `COHORTS_ENABLED=false` until Phase 2.
- [ ] Confirm the public catalogue shows only Helpdesk 101, Cyber 101, Job-Ready IT Support and Security Ready.
- [ ] Check homepage, catalogue and course images on the deployed preview.
- [ ] Review legal pages and refund procedures before accepting live payments.
- [ ] Obtain owner approval before merging to `main`, switching to live Flutterwave keys or enabling real transfers.
