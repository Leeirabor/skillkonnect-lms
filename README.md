# SkillKonnect

Design prototype for [skillkonnect.com](https://skillkonnect.com), a practical technology learning platform owned by Leenkonnect Solutions. The first market is Nigeria.

This build is a clickable front end with sample data. It does not take payment, send email, store accounts or stream video.

## Run it

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Use the demo bar to switch between Student, Instructor, Course manager and Admin. **All screens** lists every page. **Reset** clears changes saved in the browser.

The sample clock is 15 December 2026, so assignment due dates stay still.

## Where the sample data lives

All catalogue content, curricula, people, prices, quizzes and records are exported from [`src/data/mock-data.ts`](src/data/mock-data.ts). Lesson text for the two approved courses is in [`src/data/curriculum.ts`](src/data/curriculum.ts) and is only imported through that module.

When the real app is built, replace those exports with Supabase queries and keep the page components.

## Planned production stack

The prototype avoids features that only exist on Vercel, so it can move to the low-cost stack:

- Next.js on Cloudflare Workers or Pages, via OpenNext
- Supabase free tier for data
- Bunny Stream for video, with signed expiring URLs. The player draws its own email watermark. No video vendor is named in the interface
- Resend for email
- Paystack for payments, including a 70/30 split on individual course purchases

Images are left unoptimised (`images.unoptimized`) so the app does not need a paid image service. Lessons are text and small lab guides. Video, when a lesson has any, defaults to 480p with 720p available. No video file is shipped in this prototype.

## Prices

Naira amounts are examples. The two approved beginner courses are free. A short outside-instructor course is priced so checkout and the 70% share can be reviewed.
