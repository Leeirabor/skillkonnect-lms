# SkillKonnect setup

Local commands are in [README.md](README.md). Cloudflare and Supabase hosting are in [DEPLOY.md](DEPLOY.md).

The published app uses the database provided with the app. Accounts, courses, progress, payments and certificates are stored there. No secret is written into the source.

Open `/setup` once, while no administrator exists, and choose the first administrator’s name, email and password. That account is an administrator and its email is already confirmed. After it exists, `/setup` redirects to log in. There is no built-in password.

## Environment variables

Set these in the app’s secret store when you have the live account. Leave a variable unset to keep the safe fallback.

| Variable | Required now | Fallback when unset |
| --- | --- | --- |
| `DATABASE_URL` | Provided by the app host when `cursor-app.json` declares Postgres. Do not paste it into the repo. | Local development uses a file database in `.pglite`. Tests use an in-memory database. |
| `APP_URL` | No | Links in email use this origin when it is set, otherwise the browser origin of the request. Example: `https://skillkonnect.apps.grok.bot` |
| `DEMO_MODE` | No | Leave unset. Set to `true` only if an administrator should see the role switcher. Server actions still use the real account role. |
| `CLOUDINARY_CLOUD_NAME` | No | Video and image upload shows a clear message, and the lesson player shows a placeholder. |
| `CLOUDINARY_API_KEY` | No | Same as above. |
| `CLOUDINARY_API_SECRET` | No | Same as above. |
| `VIDEO_PROVIDER` | No | `cloudinary`. Set to `bunny` to use the Bunny Stream adapter instead. |
| `BUNNY_STREAM_API_KEY` | Only if `VIDEO_PROVIDER=bunny` | Bunny uploads stay disabled. |
| `BUNNY_LIBRARY_ID` | Only if `VIDEO_PROVIDER=bunny` | Bunny uploads stay disabled. |
| `BUNNY_TOKEN_KEY` | No | Bunny playback URLs are unsigned until this is set. |
| `PAYSTACK_SECRET_KEY` | No | Checkout is labelled simulated. It records the enrolment and the 70/30 split, and no money moves. |
| `PAYSTACK_PUBLIC_KEY` | No | Not read by the server. The hosted Paystack page is opened from the secret-key checkout. Keep the public key for a later client checkout. |
| `RESEND_API_KEY` | No | Email is written to the server log and to `email_log`. Verification and reset links are also shown once to the person who asked for them. |
| `RESEND_FROM` | No | `SkillKonnect <onboarding@resend.dev>` until you set a verified sender. |

Webhook address for Paystack: `https://skillkonnect.apps.grok.bot/api/paystack/webhook`

The signature is HMAC SHA512 of the raw body with `PAYSTACK_SECRET_KEY`, in the `x-paystack-signature` header.

## Payments

A course purchase records 70% for the instructor and 30% for SkillKonnect. If the instructor has saved a Paystack subaccount code on their profile, checkout sends that code. Create the subaccount in Paystack with `percentage_charge` of **30**. That is the share the main SkillKonnect account keeps. The instructor receives the other 70%. Subscriptions are not split.

Each subscription period is a single checkout. Nothing renews it automatically. Cancelling stops the next period. Access lasts until `renews_on`.

## Video

Uploads try Cloudinary authenticated delivery first. If the free plan rejects that type, the file is stored as a normal upload and playback uses a signed URL. Playback defaults to 480p, with 720p available. The player draws the learner’s email on top of the picture. URLs expire after one hour. The app refuses files over 80 MB.

## Demo data

`npm run seed:demo` adds a demo administrator, a demo learner and one ₦7,500 sample course on a local database. It prints a random password once. It refuses to run when `CURSOR_APP_ID` is set, so it cannot load onto the published app. The live database is seeded only with IT Support, Cybersecurity Fundamentals, and the prices and WhatsApp link.

## Learners under 18

A learner aged 13 to 17 names a parent or guardian at sign-up. Until that person confirms, the learner can browse and watch free previews. Enrolment, quizzes, assignments and discussion stay closed, and only the guardian can pay. If the guardian does not confirm within 14 days, the account is deleted. A paid Paystack charge on that account is refunded first, when the secret key is set. Learners under 13 cannot register. The WhatsApp community is hidden for anyone under 18.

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


## PayScrow escrow settlement

PayScrow course payments are quoted before checkout. The marketplace order uses two settlement accounts: 30% of PayScrow's quoted net settlement to Leenkonnect and 70% to the course instructor. This is separate from `merchantChargePercentage`, which controls who bears PayScrow's escrow fee. The current integration assigns the escrow fee to the merchant. Configure Leenkonnect's verified PayScrow settlement bank details using `PAYSCROW_LEENKONNECT_BANK_CODE`, `PAYSCROW_LEENKONNECT_ACCOUNT_NUMBER`, and `PAYSCROW_LEENKONNECT_ACCOUNT_NAME`. Instructors must save their PayScrow bank code, account number and account name in their profile. Use PayScrow bank codes from its supported-banks endpoint. Test with PayScrow staging credentials before production.
