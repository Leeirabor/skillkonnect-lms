"use server";

import { cookies } from "next/headers";
import { asActor, sql } from "@/lib/db";
import { userBySession, AppError } from "@/server/domain";
import { audit, nid } from "@/server/auth";

const service = { id: "", role: "service" };

async function adminViewer() {
  const token = (await cookies()).get("sk_session")?.value ?? "";
  const user = token ? await userBySession(token) : null;
  if (!user || user.status !== "active" || user.role !== "admin") {
    throw new AppError("Only an active administrator can manage cohorts.");
  }
  return user;
}

export async function loadCohortCourseOptions() {
  await adminViewer();
  return asActor(service, () => sql<{slug:string;title:string}>(
    `select slug,title from courses
     where status='published' and formats @> '["cohort"]'::jsonb
     order by title`,
  ));
}

export async function createCohortAction(input: {
  name:string; courseSlug:string; description:string; startsAt:string;
  endsAt:string; enrolmentClosesAt:string; capacity:number; timezone:string;
}) {
  try {
    const user = await adminViewer();
    const name = input.name.trim();
    const description = input.description.trim();
    if (name.length < 3 || name.length > 120) throw new AppError("Cohort name must be between 3 and 120 characters.");
    if (description.length > 1000) throw new AppError("Description must be 1,000 characters or fewer.");
    const capacity = Number(input.capacity);
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 500) throw new AppError("Capacity must be between 1 and 500 learners.");
    const startsAt = new Date(input.startsAt);
    const endsAt = new Date(input.endsAt);
    const closesAt = new Date(input.enrolmentClosesAt);
    if ([startsAt,endsAt,closesAt].some(d => Number.isNaN(d.getTime()))) throw new AppError("Enter valid cohort dates.");
    if (endsAt <= startsAt) throw new AppError("The end date must be after the start date.");
    if (closesAt > startsAt) throw new AppError("Enrolment must close on or before the cohort start date.");
    const course = await asActor(service, () => sql<{slug:string}>(
      `select slug from courses where slug=$1 and status='published' and formats @> '["cohort"]'::jsonb`,
      [input.courseSlug],
    ));
    if (!course.length) throw new AppError("Choose a published cohort-based course.");
    const timezone = input.timezone.trim() || "Africa/Lagos";
    try { new Intl.DateTimeFormat("en", { timeZone: timezone }); }
    catch { throw new AppError("Enter a valid timezone, such as Africa/Lagos."); }
    const id = nid();
    await asActor(service, () => sql(
      `insert into cohorts(id,name,course_slug,description,status,starts_at,ends_at,enrolment_closes_at,capacity,timezone,schedule)
       values($1,$2,$3,$4,'draft',$5,$6,$7,$8,$9,'[]'::jsonb)`,
      [id,name,input.courseSlug,description,startsAt.toISOString(),endsAt.toISOString(),closesAt.toISOString(),capacity,timezone],
    ));
    await audit(user.name,"Created cohort",name);
    return {ok:true as const};
  } catch (error) {
    return {ok:false as const,error:error instanceof Error?error.message:"Could not create cohort."};
  }
}
