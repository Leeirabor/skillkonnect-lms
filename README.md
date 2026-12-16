# SkillKonnect

Practical technology courses from Leenkonnect Solutions, for learners in Nigeria.

Accounts, courses, progress, quizzes, assignments, certificates and payments are stored in the app database. See [SETUP.md](SETUP.md) for every environment variable and for how the first administrator is created.

```bash
npm install
npm run dev
npm test
```

Open [http://localhost:3000](http://localhost:3000), then open `/setup` to create the first administrator. IT Support and Cybersecurity Fundamentals are seeded as free courses. Video, email and Paystack stay in a safe fallback until their keys are added. No video vendor is named in the interface. Playback defaults to 480p and the player draws the learner’s email as a watermark.
