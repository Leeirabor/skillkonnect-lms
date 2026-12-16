import { randomBytes } from "node:crypto";
import { createCourse, createFirstAdmin, registerAccount, verifyEmailToken } from "../src/server/domain.ts";

if (process.env.CURSOR_APP_ID) {
  console.error("Refusing to load demo data on the published app.");
  process.exit(1);
}

const password = `Demo${randomBytes(4).toString("hex")}1`;
const admins = await createFirstAdmin({
  name: "Demo Admin",
  email: "demo-admin@example.com",
  password,
  origin: "http://localhost:3000",
}).catch(() => null);

const registered = await registerAccount({
  name: "Demo Learner",
  email: "demo-learner@example.com",
  password,
  consent: true,
  dateOfBirth: "2000-04-01",
  userAgent: "seed",
  origin: "http://localhost:3000",
  ip: "demo-seed",
});
if (registered.verifyUrl) {
  const token = new URL(registered.verifyUrl).searchParams.get("token");
  if (token) await verifyEmailToken(token);
}

if (admins) {
  const { asActor, sql } = await import("../src/lib/db.ts");
  const rows = await asActor({ id: "", role: "service" }, () => sql<{ id: string }>("select id from users where email = 'demo-admin@example.com'"));
  if (rows[0]) {
    await createCourse(rows[0].id, {
      title: "Sample paid course",
      summary: "A short sample course priced at ₦7,500 so checkout can be reviewed. It is not one of the foundation curricula.",
      category: "Data",
      priceNaira: 7500,
      subscriptionEligible: false,
      publish: true,
    });
  }
}

console.log("Demo accounts use this password once. It is not written into the app:");
console.log(password);
