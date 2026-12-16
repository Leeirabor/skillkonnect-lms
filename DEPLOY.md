# Deploy SkillKonnect

Host the Next.js server on Cloudflare Containers and the database on Supabase Postgres.

This app is a long-running Node process. It keeps a Postgres pool, uses `SET LOCAL ROLE` inside a transaction, reads files from disk (legal pages and certificate fonts) and renders certificates with the native `@resvg/resvg-js` module. Cloudflare Workers, including the OpenNext and vinext adapters, cannot run that process. Put the Node server in a container and let a Worker forward HTTP to it.

Do not commit secrets. `.env`, `.env.local` and every `.env.*` file except `.env.example` are gitignored.

## 1. Supabase Postgres

1. Create a Supabase project.
2. In the dashboard, open **Connect** and copy the **session mode** pooler URI (port **5432**), not the transaction-mode URI (port 6543).

   The app opens a transaction and runs `SET LOCAL ROLE app_user` on every query. Transaction mode does not keep that session state. Session mode does.

3. Use the database user from that URI (the `postgres` role), not the anon or service API keys. Those keys are not a Postgres login.

Set:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Session pooler URI, with `?sslmode=require` if the URI does not already require SSL. This is what the running server uses. |
| `DATABASE_URL_UNPOOLED` | The same session URI. Migrations take an advisory lock, which transaction mode will not hold. Use the direct host `db.<project-ref>.supabase.co` only when the machine running migrations has IPv6. The direct host is IPv6-only unless the project has the IPv4 add-on. |

`DATABASE_URL` is required in production. If it is missing and `NODE_ENV` is `production`, the server falls back to an in-memory database that is empty after every restart. On the Cursor app host, a missing `DATABASE_URL` is an error instead. Leave `CURSOR_APP_ID` unset on Cloudflare. Only that host sets it.

## 2. Apply the schema

From a machine that can reach the session pooler, with both variables set to that URI:

```bash
npm install
node scripts/migrate.mjs
```

The script applies `migrations/001_init.sql`, `migrations/002_rls.sql` and `migrations/003_owner_rules.sql` in order, and records them in `schema_migrations`. Run it again after pulling new migration files. It skips files that are already recorded. Do not edit a migration that has already been applied. Add a new file.

`001_init.sql` creates a `NOLOGIN` role named `app_user` and grants it the tables. The server then does `SET LOCAL ROLE app_user` so the row-level policies in `002_rls.sql` apply. `CREATE ROLE` is run outside the migration transaction, because Postgres rejects it inside one. If a later query reports that the current user cannot become `app_user`, run this once in the Supabase SQL editor as `postgres` and migrate again:

```sql
grant app_user to postgres;
```

`npm run build` also runs the migrate script. A build with `DATABASE_URL` unset prints `migrate: nothing to do` and still succeeds. Apply migrations before the first request, or as part of the container start, with the variables set.

## 3. Environment variables

Set these on the container. Leave an optional variable unset to keep the fallback.

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Supabase session pooler URI. Every query uses it. |
| `DATABASE_URL_UNPOOLED` | Yes, for migrations | Same session URI, or the direct host when IPv6 is available. Used by `scripts/migrate.mjs` only. |
| `APP_URL` | Yes | Public origin with no trailing slash, for links in email and on certificates. Example: `https://skillkonnect.example.com` |
| `NODE_ENV` | Yes | `production` |
| `DEMO_MODE` | No | Leave unset. `true` shows an administrator a role switcher. Actions still use the real account role. |
| `CLOUDINARY_CLOUD_NAME` | No | With the API key and secret, lesson video and image upload uses Cloudinary. |
| `CLOUDINARY_API_KEY` | No | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | No | Cloudinary API secret. |
| `VIDEO_PROVIDER` | No | `cloudinary` when unset. Set to `bunny` to use the Bunny Stream adapter. |
| `BUNNY_STREAM_API_KEY` | Only for Bunny | Bunny Stream API key. |
| `BUNNY_LIBRARY_ID` | Only for Bunny | Bunny Stream library id. |
| `BUNNY_TOKEN_KEY` | No | Signs Bunny playback URLs. Unsigned until set. |
| `PAYSTACK_SECRET_KEY` | No | Live or test secret key. Unset means checkout is labelled simulated and no money moves. |
| `PAYSTACK_PUBLIC_KEY` | No | Not read by the server today. Keep it for a later client checkout. |
| `RESEND_API_KEY` | No | Sends verification, reset and guardian email. Unset means the message is logged and the link is shown once to the person who asked. |
| `RESEND_FROM` | No | Verified sender. Defaults to `SkillKonnect <onboarding@resend.dev>`. |
| `SK_DB` | No | Set to `memory` only for `npm test`. Never set it on the server. |
| `CURSOR_APP_ID` | No | Set only by the Cursor app host. Leave unset on Cloudflare. |
| `PORT` | No | Container listen port. The Dockerfile below uses `3000`. |

When Cloudinary is unset, uploads and the player show a placeholder. When Paystack is unset, checkout still records the enrolment and the 70/30 split. When Resend is unset, mail is stored in `email_log`.

Paystack webhook: `https://<your-domain>/api/paystack/webhook`

The signature is HMAC SHA512 of the raw body with `PAYSTACK_SECRET_KEY`, in the `x-paystack-signature` header. In the Paystack dashboard, point the webhook at that URL and use the same secret key.

## 4. Container image

Add this `Dockerfile` at the repository root. The image listens on `0.0.0.0:3000`. Certificate rendering needs the fonts under `assets/fonts/`, and the legal pages need `content/legal/`. Both are copied in.

```dockerfile
FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ENV NODE_ENV=production
RUN npm run build
EXPOSE 3000
CMD ["npx", "next", "start", "-H", "0.0.0.0", "-p", "3000"]
```

`npm run build` during the image build does not apply migrations, because `DATABASE_URL` is not in the image. Run `node scripts/migrate.mjs` from a trusted machine before serving traffic, with the Supabase variables exported in that shell.

Give the container internet access. It has to reach Supabase, and Paystack, Resend and Cloudinary when those keys are set. Do not pass secrets as image build arguments.

## 5. Cloudflare Worker in front of one container

Use one Durable Object, always the same name, so every request reaches the same Node process. A pool of containers would split the in-memory rate limiter and is unnecessary, because the database is in Supabase.

Worker entry, for example `cloudflare/skillkonnect.ts`:

```ts
import { DurableObject } from "cloudflare:workers";

const PORT = 3000;

interface Env {
  SKILLKONNECT: DurableObjectNamespace;
  DATABASE_URL: string;
  DATABASE_URL_UNPOOLED: string;
  APP_URL: string;
  DEMO_MODE?: string;
  CLOUDINARY_CLOUD_NAME?: string;
  CLOUDINARY_API_KEY?: string;
  CLOUDINARY_API_SECRET?: string;
  VIDEO_PROVIDER?: string;
  BUNNY_STREAM_API_KEY?: string;
  BUNNY_LIBRARY_ID?: string;
  BUNNY_TOKEN_KEY?: string;
  PAYSTACK_SECRET_KEY?: string;
  PAYSTACK_PUBLIC_KEY?: string;
  RESEND_API_KEY?: string;
  RESEND_FROM?: string;
}

export class SkillKonnectContainer extends DurableObject<Env> {
  private starting: Promise<void> | undefined;

  async fetch(request: Request): Promise<Response> {
    this.starting ??= this.start().finally(() => {
      this.starting = undefined;
    });
    await this.starting;
    const url = new URL(request.url);
    url.protocol = "http:";
    url.host = "container";
    return this.ctx.container!.getTcpPort(PORT).fetch(new Request(url, request));
  }

  private async start(): Promise<void> {
    const container = this.ctx.container;
    if (!container) throw new Error("Container is not configured");
    if (!container.running) {
      container.start({
        image: container.images.base,
        instance: "standard",
        enableInternet: true,
        env: {
          NODE_ENV: "production",
          PORT: String(PORT),
          DATABASE_URL: this.env.DATABASE_URL,
          DATABASE_URL_UNPOOLED: this.env.DATABASE_URL_UNPOOLED,
          APP_URL: this.env.APP_URL,
          DEMO_MODE: this.env.DEMO_MODE ?? "",
          CLOUDINARY_CLOUD_NAME: this.env.CLOUDINARY_CLOUD_NAME ?? "",
          CLOUDINARY_API_KEY: this.env.CLOUDINARY_API_KEY ?? "",
          CLOUDINARY_API_SECRET: this.env.CLOUDINARY_API_SECRET ?? "",
          VIDEO_PROVIDER: this.env.VIDEO_PROVIDER ?? "",
          BUNNY_STREAM_API_KEY: this.env.BUNNY_STREAM_API_KEY ?? "",
          BUNNY_LIBRARY_ID: this.env.BUNNY_LIBRARY_ID ?? "",
          BUNNY_TOKEN_KEY: this.env.BUNNY_TOKEN_KEY ?? "",
          PAYSTACK_SECRET_KEY: this.env.PAYSTACK_SECRET_KEY ?? "",
          PAYSTACK_PUBLIC_KEY: this.env.PAYSTACK_PUBLIC_KEY ?? "",
          RESEND_API_KEY: this.env.RESEND_API_KEY ?? "",
          RESEND_FROM: this.env.RESEND_FROM ?? "",
        },
      });
    }
    const port = container.getTcpPort(PORT);
    for (let attempt = 0; attempt < 150; attempt++) {
      try {
        const response = await port.fetch("http://container/", { signal: AbortSignal.timeout(2000) });
        await response.body?.cancel();
        if (response.ok || response.status < 500) return;
      } catch {
        // Next.js is still booting.
      }
      await scheduler.wait(2000);
    }
    throw new Error("SkillKonnect did not listen on port 3000");
  }
}

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    return env.SKILLKONNECT.getByName("skillkonnect").fetch(request);
  },
};
```

`wrangler.jsonc` next to it, with the Worker root set so `main` and the Dockerfile resolve:

```json
{
  "name": "skillkonnect",
  "main": "cloudflare/skillkonnect.ts",
  "compatibility_date": "2026-12-16",
  "containers": [
    {
      "class_name": "SkillKonnectContainer",
      "scheduling_policy": "durable_object",
      "images": { "base": { "dockerfile": "./Dockerfile" } },
      "max_instances": 1
    }
  ],
  "durable_objects": {
    "bindings": [{ "name": "SKILLKONNECT", "class_name": "SkillKonnectContainer" }]
  },
  "exports": {
    "SkillKonnectContainer": { "type": "durable-object", "storage": "sqlite" }
  }
}
```

Store every secret with Wrangler, from the repository root. This writes names only into the account. It does not print the values back.

```bash
npx wrangler secret put DATABASE_URL
npx wrangler secret put DATABASE_URL_UNPOOLED
npx wrangler secret put APP_URL
npx wrangler secret put PAYSTACK_SECRET_KEY
npx wrangler secret put RESEND_API_KEY
```

Repeat `wrangler secret put` for each optional key you are ready to use. `APP_URL` can be a var instead of a secret if you prefer it in the dashboard. Docker must be running locally, because deploy builds the image:

```bash
npx wrangler deploy
```

The first deploy takes several minutes while Cloudflare provisions the image. The Worker URL can respond before the container is ready.

`instance: "standard"` is a starting size for Next.js and certificate rendering. If the container is killed for memory, raise the instance type in the `container.start` call. Keep `max_instances` at 1.

Attach the public hostname under **Workers & Pages**, the `skillkonnect` Worker, **Domains & Routes**. Set `APP_URL` to that exact origin, including `https`, and redeploy so mail and certificate links match.

## 6. After it is up

1. Open `https://<your-domain>/setup` once and create the first administrator.
2. Sign in and confirm the two free courses are listed.
3. Confirm `/terms`, `/privacy`, `/refund-policy`, `/instructor-terms`, `/community-guidelines` and `/cookies` show the draft header and the text from `content/legal/`.
4. Send a Paystack test webhook only after `PAYSTACK_SECRET_KEY` is the same key as the Paystack dashboard.

Disk on the container is ephemeral. Accounts, progress and payments live in Supabase, so a new container instance does not lose them. Do not rely on the container disk for uploads. Assignment files over the database cap, and lesson video, go to Cloudinary or Bunny when those keys exist. Without the keys, assignment files up to 5 MB are stored in Postgres.
