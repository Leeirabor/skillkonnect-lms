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

The current payment and homepage work is kept on `feature/flutterwave-payscrow-homepage`. Do not merge it into `main` or deploy it until the owner approves.

## Environment variables

Set variables in the Render service's **Environment** page. Never commit real keys or paste them into source files.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Persistent PostgreSQL connection string. Required in production. |
| `MIGRATION_DATABASE_URL` | Dedicated database-owner connection string used only by production schema migrations. Required in production; keep `DATABASE_URL` restricted for normal application access. |
| `APP_URL` | Public application origin, without a trailing slash (for example, `https://skillkonnect.onrender.com`). |
| `FLW_SECRET_KEY` | Flutterwave API secret. Use a test key during testing. |
| `FLW_SECRET_HASH` | The webhook secret hash configured in Flutterwave Dashboard. This is not the API secret key. |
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

There is no escrow and no automatic split at checkout. Course payments first settle to SkillKonnect. The application records 70% of the course price (before VAT) as instructor earnings and 30% as SkillKonnect revenue. Subscription revenue belongs to SkillKonnect.

After a learner earns a course-completion certificate, the instructor's share becomes eligible seven days later. An administrator can approve a payout when the instructor's eligible balance reaches at least ₦5,000. The Flutterwave bank-transfer fee is deducted from the instructor's share.

Configure and test Flutterwave bank transfers using test credentials before any live payout. The Flutterwave account must have transfer permissions enabled and the Render service's outbound IP ranges allowlisted. Render's default ranges are shared; if Flutterwave requires dedicated IPs, Render Dedicated IPs require a Pro workspace or you must use another static-egress solution. Subscribe the webhook to both `charge.completed` and `transfer.completed` events; both are handled at the same `/api/flutterwave/webhook` endpoint. Transfers with uncertain outcomes are held for manual reconciliation; check the Flutterwave Dashboard before retrying to avoid duplicate payments.

## Launch checklist

- [ ] Confirm the production database is backed up and migrations are applied.
- [ ] Confirm all required environment variables are set in Render.
- [ ] Confirm Flutterwave test checkout, webhook verification and payment fulfilment.
- [ ] Confirm instructor bank-account resolution and test transfer.
- [ ] Confirm payout status updates and manual reconciliation.
- [ ] Check homepage, catalogue and course images on the deployed preview.
- [ ] Review legal pages and refund procedures before accepting live payments.
- [ ] Obtain owner approval before merging to `main`, switching to live Flutterwave keys or enabling real transfers.
