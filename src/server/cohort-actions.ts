"use server";

import { cookies } from "next/headers";
import { asActor, sql } from "@/lib/db";
import { accountGate, userBySession, AppError } from "@/server/domain";
import { audit, nid } from "@/server/auth";
import { notifyRoles, notifyUser } from "@/server/notifications";

const service = { id: "", role: "service" };

async function viewer() {
  const token = (await cookies()).get("sk_session")?.value ?? "";
  const user = token ? await userBySession(token) : null;
  if (!user || user.status !== "active") throw new AppError("Sign in with an active account to continue.");
  return user;
}

function requireStaff(role: string, allowed: string[]) {
  if (!allowed.includes(role)) throw new AppError("You do not have permission to manage this cohort.");
}

export async function loadCohortHub() {
  const user = await viewer();
  const rows = await asActor(service, () => sql<Record<string, any>>(
    `select c.*, co.title as course_title, u.name as instructor_name,
       (select count(*)::int from enrolments e where e.cohort_id=c.id and e.status in ('active','completed')) as learner_count,
       (select count(*)::int from cohort_sessions s where s.cohort_id=c.id) as session_count
     from cohorts c join courses co on co.slug=c.course_slug
     left join users u on u.id=c.instructor_id
     where ($1 in ('admin','course_manager') or ($1='instructor' and c.instructor_id=$2)
       or ($1='student' and (c.status='active' or exists(select 1 from enrolments e where e.cohort_id=c.id and e.user_id=$2))))
     order by c.starts_at asc`,
    [user.role, user.id],
  ));
  const sessions = rows.length ? await asActor(service, () => sql<Record<string, any>>(
    "select s.*, c.name as cohort_name from cohort_sessions s join cohorts c on c.id=s.cohort_id where c.id = any($1::text[]) order by s.starts_at",
    [rows.map((row) => String(row.id))],
  )) : [];
  const staff = user.role === "admin" ? await asActor(service, () => sql<{id:string;name:string;role:string}>(
    "select id,name,role from users where role in ('instructor','course_manager','admin') and status='active' order by name",
  )) : [];
  const enrolled = user.role === "student" ? await asActor(service, () => sql<{ cohort_id: string }>(
    "select cohort_id from enrolments where user_id=$1 and cohort_id is not null and status in ('active','completed')", [user.id],
  )) : [];
  const enrolledIds = new Set(enrolled.map((row) => row.cohort_id));
  return {
    role: user.role,
    viewerId: user.id,
    cohorts: rows.map((row) => ({
      id: String(row.id), name: String(row.name), courseSlug: String(row.course_slug),
      courseTitle: String(row.course_title), description: String(row.description || ""),
      status: String(row.status), startsAt: new Date(row.starts_at).toISOString(),
      endsAt: new Date(row.ends_at).toISOString(), closesAt: new Date(row.enrolment_closes_at).toISOString(),
      capacity: Number(row.capacity), learnerCount: Number(row.learner_count),
      instructorId: String(row.instructor_id || ""), instructorName: String(row.instructor_name || ""),
      timezone: String(row.timezone), schedule: Array.isArray(row.schedule) ? row.schedule : JSON.parse(String(row.schedule || "[]")),
      sessionCount: Number(row.session_count), joined: enrolledIds.has(String(row.id)),
    })),
    staff: staff.map(row=>({id:String(row.id),name:String(row.name),role:String(row.role)})),
    sessions: sessions.map((row) => ({
      id: String(row.id), cohortId: String(row.cohort_id), cohortName: String(row.cohort_name),
      title: String(row.title), startsAt: new Date(row.starts_at).toISOString(),
      endsAt: new Date(row.ends_at).toISOString(), location: String(row.location || "Online"),
      meetingUrl: String(row.meeting_url || ""), sessionType: String(row.session_type),
      notes: String(row.notes || ""),
    })),
  };
}

export async function joinCohortAction(cohortId: string) {
  try {
    const user = await viewer();
    if (user.role !== "student") throw new AppError("Only student accounts can join a cohort.");
    if (!user.email_verified_at) throw new AppError("Confirm your email before joining a cohort.");
    const gate = await accountGate(user);
    if (gate !== "adult" && gate !== "confirmed") throw new AppError("A parent or guardian must confirm this account before cohort enrolment.");
    const rows = await asActor(service, () => sql<{ id: string; course_slug: string; name: string }>(
      `with target as (
         select id,course_slug,name,capacity from cohorts
         where id=$1 and status='active' and now() < starts_at and now() <= enrolment_closes_at
         for update
       ), counts as (
         select count(*)::int as n from enrolments where cohort_id=$1 and status in ('active','completed')
       )
       insert into enrolments(id,user_id,course_slug,access,status,cohort_id)
       select $2,$3,t.course_slug,'cohort','active',t.id
       from target t,counts
       where counts.n < t.capacity
       on conflict(user_id,course_slug) do update
         set access='cohort',status='active',cohort_id=excluded.cohort_id,started_on=now()
         where enrolments.status='refunded'
       returning id`,
      [cohortId,nid(),user.id],
    ));
    if (!rows.length) {
      const existing = await asActor(service, () => sql<{ status: string }>(
        "select e.status from enrolments e join cohorts c on c.id=e.cohort_id where e.user_id=$1 and c.id=$2",
        [user.id,cohortId],
      ));
      if (existing[0]) throw new AppError("You have already joined this cohort.");
      throw new AppError("This cohort is full, closed or not yet open for enrolment.");
    }
    const cohort = await asActor(service, () => sql<{ name: string; course_slug: string }>("select name,course_slug from cohorts where id=$1",[cohortId]));
    await audit(user.name,"Joined cohort",cohort[0]?.name ?? cohortId);
    await notifyUser(user.id,{kind:"enrolment",title:"Cohort enrolment confirmed",message:`You joined ${cohort[0]?.name ?? "the cohort"}.`,href:"/student/cohorts"});
    await notifyRoles(["admin","course_manager"],{kind:"enrolment",title:"New cohort enrolment",message:`${user.name} joined ${cohort[0]?.name ?? "a cohort"}.`,href:"/admin/cohorts"});
    return {ok:true as const};
  } catch(error) { return {ok:false as const,error:error instanceof Error?error.message:"Could not join this cohort."}; }
}

export async function updateCohortStatusAction(cohortId: string, status: string) {
  try {
    const user = await viewer();
    requireStaff(user.role,["admin","course_manager"]);
    if (!["draft","active","paused","completed","cancelled"].includes(status)) throw new AppError("Choose a valid cohort status.");
    const rows = await asActor(service,()=>sql<{name:string}>(
      "update cohorts set status=$2,updated_at=now() where id=$1 returning name",[cohortId,status],
    ));
    if(!rows.length) throw new AppError("Cohort not found.");
    await audit(user.name,"Updated cohort status",`${rows[0].name}: ${status}`);
    return {ok:true as const};
  } catch(error) {return {ok:false as const,error:error instanceof Error?error.message:"Could not update cohort."};}
}

export async function assignCohortStaffAction(cohortId: string, instructorId: string, managerId: string) {
  try {
    const user=await viewer(); requireStaff(user.role,["admin"]);
    const instructors= instructorId ? await asActor(service,()=>sql<{id:string}>("select id from users where id=$1 and role='instructor' and status='active'",[instructorId])) : [];
    const managers= managerId ? await asActor(service,()=>sql<{id:string}>("select id from users where id=$1 and role in ('course_manager','admin') and status='active'",[managerId])) : [];
    if(instructorId && !instructors.length) throw new AppError("Choose an active approved instructor.");
    if(managerId && !managers.length) throw new AppError("Choose an active cohort manager.");
    await asActor(service,()=>sql("update cohorts set instructor_id=nullif($2,''),manager_id=nullif($3,''),updated_at=now() where id=$1",[cohortId,instructorId,managerId]));
    await audit(user.name,"Assigned cohort staff",cohortId);
    return {ok:true as const};
  } catch(error) {return {ok:false as const,error:error instanceof Error?error.message:"Could not assign cohort staff."};}
}

export async function markCohortAttendanceAction(sessionId: string, studentId: string, status: string, note = "") {
  try {
    const user=await viewer();
    if(!["admin","course_manager","instructor"].includes(user.role)) throw new AppError("Only cohort staff can mark attendance.");
    if(!["present","late","absent","excused"].includes(status)) throw new AppError("Choose a valid attendance status.");
    const rows=await asActor(service,()=>sql<{cohort_id:string;instructor_id:string}>(
      "select c.id as cohort_id,c.instructor_id from cohort_sessions s join cohorts c on c.id=s.cohort_id where s.id=$1",[sessionId],
    ));
    const session=rows[0]; if(!session) throw new AppError("Session not found.");
    if(user.role==="instructor" && session.instructor_id!==user.id) throw new AppError("You are not assigned to this cohort.");
    const enrolled=await asActor(service,()=>sql("select id from enrolments where user_id=$1 and cohort_id=$2 and status in ('active','completed')",[studentId,session.cohort_id]));
    if(!enrolled.length) throw new AppError("This learner is not enrolled in the cohort.");
    await asActor(service,()=>sql(
      `insert into cohort_attendance(id,cohort_id,session_id,student_id,status,note,marked_by)
       values($1,$2,$3,$4,$5,$6,$7)
       on conflict(session_id,student_id) do update set status=excluded.status,note=excluded.note,marked_by=excluded.marked_by,marked_at=now()`,
      [nid(),session.cohort_id,sessionId,studentId,status,note.slice(0,500),user.id],
    ));
    await audit(user.name,"Marked cohort attendance",`${sessionId}: ${studentId} ${status}`);
    return {ok:true as const};
  } catch(error) {return {ok:false as const,error:error instanceof Error?error.message:"Could not mark attendance."};}
}

export async function requestMentorshipAction(goal: string, availability: string) {
  try {
    const user=await viewer(); if(user.role!=="student") throw new AppError("Mentorship requests are for student accounts.");
    if(!user.email_verified_at) throw new AppError("Confirm your email first.");
    if(goal.trim().length<15) throw new AppError("Describe your learning or career goal in at least 15 characters.");
    await asActor(service,()=>sql("insert into mentorship_requests(id,student_id,goal,availability) values($1,$2,$3,$4)",[nid(),user.id,goal.trim().slice(0,2000),availability.trim().slice(0,500)]));
    await notifyRoles(["admin","course_manager"],{kind:"support",title:"Mentorship request",message:`${user.name} requested career mentorship.`,href:"/admin/cohorts"});
    return {ok:true as const};
  } catch(error) {return {ok:false as const,error:error instanceof Error?error.message:"Could not submit request."};}
}

export async function submitCareerAssessmentAction(targetRole: string, answers: Record<string, number>) {
  try {
    const user=await viewer(); if(user.role!=="student") throw new AppError("Career assessments are for students.");
    const values=Object.values(answers);
    if(!targetRole.trim() || values.length<3 || values.some(v=>!Number.isInteger(v)||v<0||v>4)) throw new AppError("Complete the role and all skill ratings.");
    const score=Math.round(values.reduce((a,b)=>a+b,0)/(values.length*4)*100);
    const recommendations=score<40?["Start with foundational courses and guided practice.","Complete one small project and ask for feedback."]:score<70?["Build two portfolio projects that demonstrate your skills.","Practise explaining your technical decisions."]:["Polish your portfolio and CV for your target role.","Practise technical interviews and workplace scenarios."];
    await asActor(service,()=>sql("insert into career_assessments(id,user_id,target_role,skill_scores,readiness_score,recommendations) values($1,$2,$3,$4::jsonb,$5,$6::jsonb)",[nid(),user.id,targetRole.trim().slice(0,120),JSON.stringify(answers),score,JSON.stringify(recommendations)]));
    await audit(user.name,"Completed career readiness assessment",targetRole);
    return {ok:true as const,score,recommendations};
  } catch(error) {return {ok:false as const,error:error instanceof Error?error.message:"Could not save assessment."};}
}
