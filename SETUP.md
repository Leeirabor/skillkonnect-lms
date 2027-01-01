# SkillKonnect setup

Local commands are in [README.md](README.md). Cloudflare and Supabase hosting are in [DEPLOY.md](DEPLOY.md).

The published app uses the database provided with the app. Accounts, courses, progress, payments and certificates are stored there. No secret is written into the source.

Open `/setup` once, while no administrator exists, and choose the first administrator’s name, email and password. That account is an administrator and its email is already confirmed. After it exists, `/setup` redirects to log in. There is no built-in password.

## Environment variables

Set secrets in Render's Environment settings. Never commit secret keys or paste them into source files.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Production PostgreSQL connection supplied by the host. |
| `APP_URL` | Public application URL used when generating callback and email links. |
| `FLW_SECRET_KEY` | Flutterwave API secret key. Use the test secret key while testing and the live key only after approval. |
| `FLW_PUBLIC_KEY` | Flutterwave public key. The current hosted-checkout flow does not expose it to the browser. |
| `FLW_SECRET_HASH` | The webhook secret hash configured in Flutterwave Dashboard → Settings → Webhooks. It is not the API secret key. |
| `RESEND_API_KEY` | Optional email delivery. Without it, development emails are written to the local email log. |
| `RESEND_FROM` | Optional verified sender address for Resend. |

Other variables for media uploads and video hosting are documented in [DEPLOY.md](DEPLOY.md). PayScrow settings remain in `.env.example` for a future reactivation, but PayScrow is not available in the current checkout.

## Flutterwave payments

The active checkout provider is Flutterwave only. Checkout creates a hosted payment link using `FLW_SECRET_KEY`. The learner returns to:

`https://YOUR-DOMAIN/checkout/success?reference=...`

Configure this webhook in Flutterwave Dashboard and subscribe it to both `charge.completed` and `transfer.completed` events:

`https://YOUR-DOMAIN/api/flutterwave/webhook`

For the current v3 integration, Flutterwave sends the `verif-hash` header. The application compares it with `FLW_SECRET_HASH`, then verifies the transaction directly with Flutterwave before granting course access or activating a subscription. A browser redirect or webhook alone is not treated as proof of payment.

Use Flutterwave test credentials for initial testing. Confirm the secret key and webhook hash are both test-account values. Do not switch to live keys until the end-to-end test is successful and you approve the launch.

In development, the app may show a simulated checkout when Flutterwave credentials are absent. Production checkout fails closed if the Flutterwave secret key is missing; it must never grant free access through the development simulation.

Course revenue allocation is 70% instructor and 30% SkillKonnect, calculated on the course price before VAT. Subscription revenue belongs entirely to SkillKonnect. Learner payments settle to SkillKonnect through Flutterwave; there is no escrow.

Instructor earnings are recorded when a paid course purchase is fulfilled. They become eligible 7 days after the sale is confirmed. A refund inside that 7-day window cancels the pending payout entry. Checkout charges the learner the price plus VAT only; SkillKonnect bears Flutterwave collection fees. Automatic Flutterwave checkout splits stay off unless `INSTRUCTOR_PAYOUT_MODE=split` and `FLW_MARKETPLACE_APPROVED=true`. Administrators can approve monthly payouts (or earlier) once an instructor's eligible balance reaches ₦5,000. The instructor must save a Nigerian bank code and 10-digit account number in their profile; if Flutterwave marks that bank as branch-based, they must also select a valid branch. Flutterwave resolves and verifies the account name. The current payout workflow quotes the Flutterwave bank-transfer fee and deducts it from the instructor's 70% share before initiating the transfer. Administrators can check transfer status from the payout screen. If a transfer request times out before its response is confirmed, the payout is held for manual review; check Flutterwave Dashboard using its reference before retrying.

The Flutterwave account must be enabled and funded for transfers, and the account's transfer permissions and IP allowlisting must be configured in Flutterwave Dashboard. Flutterwave requires the server's outbound IPs to be allowlisted. Render's default outbound ranges are shared; if Flutterwave requires dedicated IPs rather than accepting those ranges, Render Dedicated IPs require a Pro workspace or you must use another static-egress solution. Use test credentials for end-to-end payment and transfer tests. Do not switch to live credentials until the complete flow has been tested and you approve launch.

Each subscription period is a single checkout. Nothing renews automatically. Cancelling stops the next period. Access lasts until `renews_on`.

## Video

Uploads try Cloudinary authenticated delivery first. If the free plan rejects that type, the file is stored as a normal upload and playback uses a signed URL. Playback defaults to 480p, with 720p available. The player draws the learner’s email on top of the picture. URLs expire after one hour. The app refuses files over 80 MB.

## Demo data

`npm run seed:demo` adds a demo administrator, a demo learner and one ₦7,500 sample course on a local database. It prints a random password once. It refuses to run when `CURSOR_APP_ID` is set, so it cannot load onto the published app. The live database is seeded with Helpdesk 101, Cyber 101, Job-Ready IT Support, Security Ready, and the prices and WhatsApp link. Demo cohorts and demo courses are archived.

## Learners under 18

A learner aged 13 to 17 names a parent or guardian at sign-up. Until that person confirms, the learner can browse and watch free previews. Enrolment, quizzes, assignments and discussion stay closed, and only the guardian can pay. If the guardian does not confirm within 14 days, the account is deleted. A payment refund on that account must be processed and reconciled with Flutterwave before the refund is recorded in SkillKonnect. Learners under 13 cannot register. The WhatsApp community is hidden for anyone under 18.

## VAT, attempts and cookies

Prices are before VAT. VAT is on by default at 7.5%, and an administrator can change the rate or turn it off. Checkout and receipts show the price, the VAT and the total. A refund returns that total, including VAT. The 70/30 split is calculated on the price before VAT.

A quiz allows three attempts. The highest score counts. Three failed attempts lock that quiz for 24 hours. An assignment allows the original submission and two resubmissions. Those numbers are settings.

The cookie banner keeps essential cookies on. Analytics cookies stay off until the person accepts them. No analytics service is connected, so accepting does not send data. The choice is stored in `sk_cookies`.

Sign-up and an instructor application record terms version 0.2 and the time they were accepted.

The legal pages show a draft header and the Markdown in `content/legal/`. Those drafts are pending lawyer review.

## Scripts

```bash
npm run dev
npm test
npm run build
npm run seed:demo
```
