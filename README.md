# SkillKonnect

Practical technology courses from Leenkonnect Solutions, for learners in Nigeria.

Accounts, courses, progress, quizzes, assignments, certificates and payments are stored in Postgres. On a laptop, with no database URL set, the app uses a local file database instead. Behaviour of each setting is in [SETUP.md](SETUP.md). Production hosting is in [DEPLOY.md](DEPLOY.md).

## What you need

- Node.js 22 or newer
- npm

## Run it locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), then open [/setup](http://localhost:3000/setup) and create the first administrator. That page works only while no administrator exists. The account you create there is already confirmed. There is no built-in password.

The launch catalogue seeds free Helpdesk 101 and Cyber 101, plus paid Job-Ready IT Support and Security Ready. Paid checkout stays closed until `PAID_CHECKOUT_ENABLED=true`. Video and email stay in a safe fallback until their keys are set. Payments use Flutterwave test credentials; the development-only simulated checkout is disabled in production. No video vendor is named in the interface.

Local data is kept in `.pglite/` (ignored by git). Stop the dev server before running another command that opens that folder. Delete `.pglite/` if you want an empty database, then start the server again and visit `/setup`.

If the shell already has `DATABASE_URL` set for some other database, start the app without it so this checkout does not write there:

```bash
env -u DATABASE_URL npm run dev
```

Optional keys go in `.env.local`. Start from [.env.example](.env.example). Leave `DATABASE_URL` empty for the local file database.

## Check it

```bash
npm test
npm run lint
npm run build
npm start
```

`npm test` uses an in-memory database and does not touch `.pglite/`. `npm start` serves the production build at [http://localhost:3000](http://localhost:3000). The build applies SQL migrations only when `DATABASE_URL` is set.

## Demo accounts

On a local database only:

```bash
npm run seed:demo
```

This adds a demo administrator, a demo learner and one sample paid course, and prints a random password once. It refuses to run when `CURSOR_APP_ID` is set, so it cannot load onto the Cursor-hosted app.
