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

## Instructor direct settlement

New eligible instructor course purchases are split during Flutterwave checkout using a collection subaccount registered to the instructor's verified Nigerian bank account.

- 70% of the course price before VAT is allocated to the instructor.
- SkillKonnect receives the remaining platform share, including applicable VAT.
- Subscription payments and Leenkonnect-owned course payments remain with SkillKonnect.
- Flutterwave settles each subaccount according to its settlement cycle. SkillKonnect does not hold the instructor share for seven days or initiate ordinary instructor transfers.
- Instructor bank details are verified before a subaccount is registered. The instructor must also provide a mobile contact number.
- The code fails closed for instructor-led paid courses while `FLW_MARKETPLACE_APPROVED` is not `true`, or when the instructor's subaccount is not configured. It must never silently collect the full amount into SkillKonnect's account instead.

**Before enabling this flow:** obtain written Flutterwave approval for SkillKonnect's marketplace/subaccount arrangement; confirm that the merchant account is configured for automatic (not manual) settlement; confirm the 30% platform commission, course VAT, Flutterwave's documented 7.5% VAT on the transaction fee, split fees and CBN stamp-duty treatment with Flutterwave; and test a complete split transaction and both settlement records using test credentials. Flutterwave's split-payment feature requires automatic settlement. Marketplace operators are also responsible for vetting their subaccounts and handling disputes/chargebacks under Flutterwave's marketplace terms.

Historical instructor earnings created before checkout splitting remain in the legacy manual payout queue so they can be reconciled without paying new split transactions twice. Do not process a legacy payout against a payment that already has a Flutterwave split subaccount recorded.

## Launch checklist

- [ ] Confirm the production database is backed up and migrations are applied.
- [ ] Confirm all required environment variables are set in Render.
- [ ] Confirm Flutterwave test checkout, webhook verification and payment fulfilment.
- [ ] Obtain Flutterwave's written marketplace/subaccount approval and confirm automatic settlement.
- [ ] Confirm instructor bank-account resolution and create test subaccounts.
- [ ] Test 30% / 70% checkout splitting, settlement records, webhook verification, fees, VAT and stamp duty.
- [ ] Check homepage, catalogue and course images on the deployed preview.
- [ ] Review legal pages and refund procedures before accepting live payments.
- [ ] Obtain owner approval before merging to `main`, switching to live Flutterwave keys or enabling real transfers.
