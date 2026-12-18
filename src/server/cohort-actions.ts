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
  const rows = await asActor(service, () => sql<Record<string, unknown>>(
    `select c.*, co.title as course_title, u.name as instructor_name, m.name as manager_name,
       (select count(*)::int from enrolments e where e.cohort_id=c.id and e.status in ('active','completed')) as learner_count,
       (select count(*)::int from cohort_sessions s where s.cohort_id=c.id) as session_count
     from cohorts c join courses co on co.slug=c.course_slug
     left join users u on u.id=c.instructor_id
     left join users m on m.id=c.manager_id
     where ($1='admin' or ($1='course_manager' and c.manager_id=$2) or ($1='instructor' and c.instructor_id=$2)
       or ($1='student' and (c.status='active' or exists(select 1 from enrolments e where e.cohort_id=c.id and e.user_id=$2))))
     order by c.starts_at asc`,
    [user.role, user.id],
  ));
  const sessions = rows.length ? await asActor(service, () => sql<Record<string, unknown>>(
    `select s.*, c.name as cohort_name, c.timezone from cohort_sessions s join cohorts c on c.id=s.cohort_id
     where c.id = any($1::text[]) and ($2 in ('admin','course_manager') or ($2='instructor' and c.instructor_id=$3)
       or exists(select 1 from enrolments e where e.cohort_id=c.id and e.user_id=$3 and e.status in ('active','completed')))
     order by s.starts_at`,
    [rows.map((row) => String(row.id)),user.role,user.id],
  )) : [];
  const roster = ["admin","course_manager","instructor"].includes(user.role) && rows.length ? await asActor(service, () => sql<Record<string, unknown>>(
    `select e.cohort_id,e.user_id,u.name from enrolments e join users u on u.id=e.user_id
     where e.cohort_id=any($1::text[]) and e.status in ('active','completed') order by u.name`,
    [rows.map((row)=>String(row.id))],
  )) : [];
  const attendance = ["admin","course_manager","instructor"].includes(user.role) && sessions.length ? await asActor(service, () => sql<Record<string, unknown>>(
    "select session_id,student_id,status,note from cohort_attendance where session_id=any($1::text[])",
    [sessions.map((row)=>String(row.id))],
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
      status: String(row.status), startsAt: new Date(String(row.starts_at)).toISOString(),
      endsAt: new Date(String(row.ends_at)).toISOString(), closesAt: new Date(String(row.enrolment_closes_at)).toISOString(),
      capacity: Number(row.capacity), learnerCount: Number(row.learner_count),
      instructorId: String(row.instructor_id || ""), instructorName: String(row.instructor_name || ""), managerId: String(row.manager_id || ""), managerName: String(row.manager_name || ""),
      timezone: String(row.timezone), schedule: Array.isArray(row.schedule) ? row.schedule : JSON.parse(String(row.schedule || "[]")),
      sessionCount: Number(row.session_count), joined: enrolledIds.has(String(row.id)),
    })),
    staff: staff.map(row=>({id:String(row.id),name:String(row.name),role:String(row.role)})),
    roster: roster.map(row=>({cohortId:String(row.cohort_id),studentId:String(row.user_id),name:String(row.name)})),
    attendance: attendance.map(row=>({sessionId:String(row.session_id),studentId:String(row.student_id),status:String(row.status),note:String(row.note||"")})),
    sessions: sessions.map((row) => ({
      id: String(row.id), cohortId: String(row.cohort_id), cohortName: String(row.cohort_name),
      title: String(row.title), startsAt: new Date(String(row.starts_at)).toISOString(),
      endsAt: new Date(String(row.ends_at)).toISOString(), location: String(row.location || "Online"),
      meetingUrl: String(row.meeting_url || ""), sessionType: String(row.session_type), timezone: String(row.timezone || "Africa/Lagos"),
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
         where id=$1 and status='active' and now() <= enrolment_closes_at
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
         where enrolments.status='refunded' or (enrolments.status in ('active','completed') and enrolments.cohort_id is null)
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
    const rows = await asActor(service,()=>sql<{name:string;manager_id:string|null}>(
      "select name,manager_id from cohorts where id=$1",[cohortId],
    ));
    if(!rows.length) throw new AppError("Cohort not found.");
    if(user.role==="course_manager" && rows[0].manager_id!==user.id) throw new AppError("You are not assigned to manage this cohort.");
    await asActor(service,()=>sql("update cohorts set status=$2,updated_at=now() where id=$1",[cohortId,status]));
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
    const updated=await asActor(service,()=>sql<{course_slug:string}>(
      `update cohorts set instructor_id=nullif($2,''),manager_id=nullif($3,''),updated_at=now() where id=$1 returning course_slug`,
      [cohortId,instructorId,managerId],
    ));
    if(!updated.length) throw new AppError("Cohort not found.");
    const instructorName=instructorId?await asActor(service,()=>sql<{name:string}>("select name from users where id=$1",[instructorId])):[];
    await asActor(service,()=>sql(
      "update courses set instructor_id=nullif($2,''),instructor_name=$3 where slug=$1",
      [updated[0].course_slug,instructorId,instructorName[0]?.name||"SkillKonnect"],
    ));
    await audit(user.name,"Assigned cohort staff",cohortId);
    return {ok:true as const};
  } catch(error) {return {ok:false as const,error:error instanceof Error?error.message:"Could not assign cohort staff."};}
}

export async function markCohortAttendanceAction(sessionId: string, studentId: string, status: string, note = "") {
  try {
    const user=await viewer();
    if(!["admin","course_manager","instructor"].includes(user.role)) throw new AppError("Only cohort staff can mark attendance.");
    if(!["present","late","absent","excused"].includes(status)) throw new AppError("Choose a valid attendance status.");
    const rows=await asActor(service,()=>sql<{cohort_id:string;instructor_id:string|null;manager_id:string|null}>(
      "select c.id as cohort_id,c.instructor_id,c.manager_id from cohort_sessions s join cohorts c on c.id=s.cohort_id where s.id=$1",[sessionId],
    ));
    const session=rows[0]; if(!session) throw new AppError("Session not found.");
    if(user.role==="instructor" && session.instructor_id!==user.id) throw new AppError("You are not assigned to this cohort.");
    if(user.role==="course_manager" && session.manager_id!==user.id) throw new AppError("You are not assigned to manage this cohort.");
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


export async function loadPublishedLearningPaths() {
  const rows = await asActor(service, () => sql<Record<string, unknown>>(
    `select p.id,p.slug,p.title,p.description,p.career_goal,p.skill_level,p.estimated_weeks,
       co.slug as course_slug,co.title as course_title,lpc.position
     from learning_paths p
     join learning_path_courses lpc on lpc.path_id=p.id
     join courses co on co.slug=lpc.course_slug
     where p.published=true and co.status='published'
     order by p.title,lpc.position`,
  ));
  const paths = new Map<string, {id:string;slug:string;title:string;description:string;careerGoal:string;skillLevel:string;estimatedWeeks:number;courses:{slug:string;title:string}[]}>();
  for (const row of rows) {
    const id = String(row.id);
    const path = paths.get(id) ?? {
      id, slug:String(row.slug), title:String(row.title), description:String(row.description),
      careerGoal:String(row.career_goal), skillLevel:String(row.skill_level),
      estimatedWeeks:Number(row.estimated_weeks), courses:[],
    };
    path.courses.push({slug:String(row.course_slug),title:String(row.course_title)});
    paths.set(id,path);
  }
  return [...paths.values()];
}

export async function loadLearnerGrowth() {
  const user=await viewer();
  const [pathRows, projectRows, assessmentRows, mentorRows, activityRows, preferenceRows] = await Promise.all([
    asActor(service,()=>sql<Record<string, unknown>>(
      `select p.id,p.slug,p.title,p.description,p.career_goal,p.skill_level,p.estimated_weeks,
       co.slug as course_slug,co.title as course_title,lpc.position
       from learning_paths p join learning_path_courses lpc on lpc.path_id=p.id
       join courses co on co.slug=lpc.course_slug where p.published=true order by p.title,lpc.position`)),
    asActor(service,()=>sql<Record<string, unknown>>(
      `select p.*,c.title as course_title,ps.status as submission_status,ps.feedback,ps.repository_url,ps.demo_url
       from portfolio_projects p join courses c on c.slug=p.course_slug
       left join project_submissions ps on ps.project_id=p.id and ps.student_id=$1
       where exists(select 1 from enrolments e where e.user_id=$1 and e.course_slug=p.course_slug and e.status in ('active','completed'))
       order by c.title,p.position`,[user.id])),
    asActor(service,()=>sql<Record<string, unknown>>("select target_role,readiness_score,recommendations,created_at from career_assessments where user_id=$1 order by created_at desc limit 5",[user.id])),
    asActor(service,()=>sql<Record<string, unknown>>("select goal,availability,status,created_at from mentorship_requests where student_id=$1 order by created_at desc limit 5",[user.id])),
    asActor(service,()=>sql<{day:string}>(
      `select distinct date(occurred_at)::text as day from learning_activity
       where user_id=$1 and occurred_at >= now()-interval '60 days' order by day desc`,[user.id])),
    asActor(service,()=>sql<{low_bandwidth_mode:boolean;accessibility_preferences:unknown}>("select low_bandwidth_mode,accessibility_preferences from users where id=$1",[user.id])),
  ]);
  type LearningPathRow = {id:string;slug:string;title:string;description:string;careerGoal:string;skillLevel:string;estimatedWeeks:number;courses:{slug:string;title:string}[]};
  const paths = new Map<string,LearningPathRow>();
  for(const row of pathRows){
    const id=String(row.id);
    const item=paths.get(id)??{id,slug:String(row.slug),title:String(row.title),description:String(row.description),careerGoal:String(row.career_goal),skillLevel:String(row.skill_level),estimatedWeeks:Number(row.estimated_weeks),courses:[]};
    item.courses.push({slug:String(row.course_slug),title:String(row.course_title)});
    paths.set(id,item);
  }
  const activeDays=new Set(activityRows.map(r=>r.day));
  let streak=0;const cursor=new Date();cursor.setHours(0,0,0,0);
  while(activeDays.has(cursor.toISOString().slice(0,10))){streak++;cursor.setDate(cursor.getDate()-1);}
  return {
    paths:[...paths.values()],
    projects:projectRows.map(r=>({id:String(r.id),courseSlug:String(r.course_slug),courseTitle:String(r.course_title),title:String(r.title),brief:String(r.brief),skills:Array.isArray(r.skills)?r.skills.map(String):JSON.parse(String(r.skills||"[]")) as string[],evidenceGuidance:String(r.evidence_guidance),status:String(r.submission_status||"not_submitted"),feedback:String(r.feedback||""),repositoryUrl:String(r.repository_url||""),demoUrl:String(r.demo_url||"")})),
    assessments:assessmentRows.map(r=>({targetRole:String(r.target_role),score:Number(r.readiness_score),recommendations:Array.isArray(r.recommendations)?r.recommendations.map(String):JSON.parse(String(r.recommendations||"[]")) as string[],createdAt:new Date(String(r.created_at)).toISOString()})),
    mentorship:mentorRows.map(r=>({goal:String(r.goal),availability:String(r.availability),status:String(r.status),createdAt:new Date(String(r.created_at)).toISOString()})),
    streak,activeDays:activeDays.size,
    accessibility:{lowBandwidth:Boolean(preferenceRows[0]?.low_bandwidth_mode),preferences:typeof preferenceRows[0]?.accessibility_preferences==="string"?JSON.parse(preferenceRows[0].accessibility_preferences):preferenceRows[0]?.accessibility_preferences??{}},
  };
}

export async function submitPortfolioProjectAction(projectId:string,summary:string,repositoryUrl:string,demoUrl:string){
  try{
    const user=await viewer();if(user.role!=="student")throw new AppError("Portfolio submissions are for students.");
    if(summary.trim().length<30)throw new AppError("Add at least 30 characters explaining your project.");
    for(const url of [repositoryUrl,demoUrl].filter(Boolean)){if(!/^https:\/\//i.test(url))throw new AppError("Portfolio links must use HTTPS.");}
    const project=await asActor(service,()=>sql<{course_slug:string;title:string}>("select course_slug,title from portfolio_projects where id=$1",[projectId]));
    if(!project[0])throw new AppError("Project not found.");
    const enrol=await asActor(service,()=>sql("select id from enrolments where user_id=$1 and course_slug=$2 and status in ('active','completed')",[user.id,project[0].course_slug]));
    if(!enrol.length)throw new AppError("Enrol in the course before submitting its portfolio project.");
    await asActor(service,()=>sql(
      `insert into project_submissions(id,project_id,student_id,summary,repository_url,demo_url,status)
       values($1,$2,$3,$4,$5,$6,'submitted')
       on conflict(project_id,student_id) do update set summary=excluded.summary,repository_url=excluded.repository_url,demo_url=excluded.demo_url,status='submitted',submitted_at=now(),feedback=''`,
      [nid(),projectId,user.id,summary.trim().slice(0,5000),repositoryUrl.trim().slice(0,500),demoUrl.trim().slice(0,500)]));
    await asActor(service,()=>sql("insert into learning_activity(id,user_id,activity_type,reference_id) values($1,$2,'portfolio_project',$3)",[nid(),user.id,projectId]));
    await notifyRoles(["admin","course_manager"],{kind:"submission",title:"Portfolio project submitted",message:`${user.name} submitted ${project[0].title}.`,href:"/admin/cohorts"});
    return {ok:true as const};
  }catch(error){return {ok:false as const,error:error instanceof Error?error.message:"Could not submit project."};}
}

export async function loadCommunityHub(){
  const user=await viewer();
  const groups=await asActor(service,()=>sql<Record<string, unknown>>(
    `select g.*,exists(select 1 from community_group_members m where m.group_id=g.id and m.user_id=$1) as joined
     from community_groups g where g.visibility='all_students'
       or (g.course_slug is not null and exists(select 1 from enrolments e where e.user_id=$1 and e.course_slug=g.course_slug and e.status in ('active','completed')))
       or g.visibility='cohort' and exists(select 1 from enrolments e where e.user_id=$1 and e.cohort_id is not null and e.status in ('active','completed'))
     order by g.name`,[user.id]));
  const joined=groups.filter(g=>g.joined).map(g=>String(g.id));
  const posts=joined.length?await asActor(service,()=>sql<Record<string, unknown>>(
    `select p.*,u.name as author_name from community_posts p join users u on u.id=p.user_id
     where p.group_id=any($1::text[]) order by p.created_at desc limit 50`,[joined])):[];
  const replies=posts.length?await asActor(service,()=>sql<Record<string, unknown>>(
    `select r.*,u.name as author_name from community_replies r join users u on u.id=r.user_id
     where r.post_id=any($1::text[]) order by r.created_at`,[posts.map(p=>String(p.id))])):[];
  return {groups:groups.map(g=>({id:String(g.id),name:String(g.name),description:String(g.description||""),joined:Boolean(g.joined)})),
    posts:posts.map(p=>({id:String(p.id),groupId:String(p.group_id),author:String(p.author_name),title:String(p.title),body:String(p.body),createdAt:new Date(String(p.created_at)).toISOString(),
      replies:replies.filter(r=>String(r.post_id)===String(p.id)).map(r=>({id:String(r.id),author:String(r.author_name),body:String(r.body),createdAt:new Date(String(r.created_at)).toISOString()}))}))};
}

export async function joinCommunityGroupAction(groupId:string){
  try{
    const user=await viewer();if(user.role!=="student")throw new AppError("Only learners can join learner communities.");
    if(!user.email_verified_at)throw new AppError("Confirm your email before joining a community.");
    const group=await asActor(service,()=>sql<{visibility:string;course_slug:string|null}>("select visibility,course_slug from community_groups where id=$1",[groupId]));
    if(!group[0])throw new AppError("Community group not found.");
    if(group[0].visibility==="enrolled"&&group[0].course_slug){
      const e=await asActor(service,()=>sql("select id from enrolments where user_id=$1 and course_slug=$2 and status in ('active','completed')",[user.id,group[0].course_slug]));
      if(!e.length)throw new AppError("You must be enrolled in the related course to join.");
    }
    if(group[0].visibility==="cohort"){
      const e=await asActor(service,()=>sql("select id from enrolments where user_id=$1 and cohort_id is not null and status in ('active','completed')",[user.id]));
      if(!e.length)throw new AppError("Join a cohort before entering this group.");
    }
    await asActor(service,()=>sql("insert into community_group_members(group_id,user_id) values($1,$2) on conflict do nothing",[groupId,user.id]));
    return {ok:true as const};
  }catch(error){return {ok:false as const,error:error instanceof Error?error.message:"Could not join group."};}
}

export async function createCommunityPostAction(groupId:string,title:string,body:string){
  try{
    const user=await viewer();if(user.role!=="student")throw new AppError("Only learners can post in the community.");
    if(title.trim().length<4||body.trim().length<10)throw new AppError("Add a clear title and a message of at least 10 characters.");
    const member=await asActor(service,()=>sql("select group_id from community_group_members where group_id=$1 and user_id=$2",[groupId,user.id]));
    if(!member.length)throw new AppError("Join the group before posting.");
    await asActor(service,()=>sql("insert into community_posts(id,group_id,user_id,title,body) values($1,$2,$3,$4,$5)",[nid(),groupId,user.id,title.trim().slice(0,160),body.trim().slice(0,4000)]));
    return {ok:true as const};
  }catch(error){return {ok:false as const,error:error instanceof Error?error.message:"Could not publish post."};}
}

export async function saveAccessibilityPreferencesAction(lowBandwidth:boolean,preferences:Record<string,boolean>){
  try{
    const user=await viewer();
    await asActor(service,()=>sql("update users set low_bandwidth_mode=$2,accessibility_preferences=$3::jsonb where id=$1",[user.id,lowBandwidth,JSON.stringify(preferences)]));
    return {ok:true as const};
  }catch(error){return {ok:false as const,error:error instanceof Error?error.message:"Could not save preferences."};}
}



export async function createCohortSessionAction(input:{cohortId:string;title:string;startsAtLocal:string;durationMinutes:number;location:string;sessionType:string;meetingUrl:string;notes:string}){
  try{
    const user=await viewer();
    if(!["admin","course_manager","instructor"].includes(user.role)) throw new AppError("Only cohort staff can create sessions.");
    const title=input.title.trim();
    if(title.length<3||title.length>160) throw new AppError("Session title must be between 3 and 160 characters.");
    if(!/^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}$/.test(input.startsAtLocal)) throw new AppError("Choose a valid session date and time.");
    const duration=Number(input.durationMinutes);
    if(!Number.isInteger(duration)||duration<15||duration>480) throw new AppError("Session duration must be between 15 minutes and 8 hours.");
    if(input.meetingUrl.trim()&&!/^https:\\/\\//i.test(input.meetingUrl.trim())) throw new AppError("Meeting links must use HTTPS.");
    if(!["live","workshop","assessment","office_hours"].includes(input.sessionType)) throw new AppError("Choose a valid session type.");
    const cohort=await asActor(service,()=>sql<{id:string;name:string;timezone:string;instructor_id:string|null;manager_id:string|null}>(
      "select id,name,timezone,instructor_id,manager_id from cohorts where id=$1",[input.cohortId],
    ));
    if(!cohort.length) throw new AppError("Cohort not found.");
    if(user.role==="instructor"&&cohort[0].instructor_id!==user.id) throw new AppError("You are not assigned to this cohort.");
    if(user.role==="course_manager"&&cohort[0].manager_id!==user.id) throw new AppError("You are not assigned to manage this cohort.");
    const id=nid();
    await asActor(service,()=>sql(
      `insert into cohort_sessions(id,cohort_id,title,starts_at,ends_at,meeting_url,location,session_type,notes)
       values($1,$2,$3,($4::timestamp at time zone $5),(($4::timestamp at time zone $5)+($6::int*interval '1 minute')),$7,$8,$9,$10)`,
      [id,input.cohortId,title,input.startsAtLocal,cohort[0].timezone,duration,input.meetingUrl.trim().slice(0,1000),input.location.trim().slice(0,160)||"Online",input.sessionType,input.notes.trim().slice(0,1000)],
    ));
    const learners=await asActor(service,()=>sql<{user_id:string}>(
      "select user_id from enrolments where cohort_id=$1 and status in ('active','completed')",[input.cohortId],
    ));
    await Promise.all(learners.map(learner=>notifyUser(learner.user_id,{kind:"session",title:"New cohort session scheduled",message:`${title} has been added to ${cohort[0].name}.`,href:"/student/cohorts"})));
    await audit(user.name,"Created cohort session",`${cohort[0].name}: ${title}`);
    return {ok:true as const};
  }catch(error){return {ok:false as const,error:error instanceof Error?error.message:"Could not create session."};}
}

export async function updateCohortSessionAction(sessionId:string,meetingUrl:string,notes:string){
  try{
    const user=await viewer();
    if(!["admin","course_manager","instructor"].includes(user.role)) throw new AppError("Only cohort staff can update session details.");
    if(meetingUrl.trim() && !/^https:\/\//i.test(meetingUrl.trim())) throw new AppError("Meeting links must use HTTPS.");
    const rows=await asActor(service,()=>sql<{instructor_id:string|null;manager_id:string|null;cohort_name:string}>(
      "select c.instructor_id,c.manager_id,c.name as cohort_name from cohort_sessions s join cohorts c on c.id=s.cohort_id where s.id=$1",[sessionId],
    ));
    if(!rows.length) throw new AppError("Session not found.");
    if(user.role==="instructor" && rows[0].instructor_id!==user.id) throw new AppError("You are not assigned to this cohort.");
    if(user.role==="course_manager" && rows[0].manager_id!==user.id) throw new AppError("You are not assigned to manage this cohort.");
    await asActor(service,()=>sql("update cohort_sessions set meeting_url=$2,notes=$3 where id=$1",[sessionId,meetingUrl.trim().slice(0,1000),notes.trim().slice(0,1000)]));
    await audit(user.name,"Updated cohort session",rows[0].cohort_name);
    return {ok:true as const};
  }catch(error){return {ok:false as const,error:error instanceof Error?error.message:"Could not update session."};}
}


export async function loadPortfolioReviewQueue(){
  const user=await viewer();
  if(!["admin","course_manager","instructor"].includes(user.role)) throw new AppError("You cannot review portfolio submissions.");
  const rows=await asActor(service,()=>sql<Record<string,unknown>>(
    `select ps.id,ps.summary,ps.repository_url,ps.demo_url,ps.status,ps.feedback,ps.submitted_at,
      p.title as project_title,c.title as course_title,u.name as student_name
     from project_submissions ps join portfolio_projects p on p.id=ps.project_id
     join courses c on c.slug=p.course_slug join users u on u.id=ps.student_id
     where ($1 in ('admin','course_manager') or c.instructor_id=$2)
     order by ps.submitted_at desc`,[user.role,user.id],
  ));
  return rows.map(r=>({id:String(r.id),summary:String(r.summary),repositoryUrl:String(r.repository_url||""),demoUrl:String(r.demo_url||""),status:String(r.status),feedback:String(r.feedback||""),submittedAt:new Date(String(r.submitted_at)).toISOString(),projectTitle:String(r.project_title),courseTitle:String(r.course_title),studentName:String(r.student_name)}));
}

export async function reviewPortfolioProjectAction(submissionId:string,status:string,feedback:string){
  try{
    const user=await viewer();
    if(!["admin","course_manager","instructor"].includes(user.role)) throw new AppError("You cannot review portfolio submissions.");
    if(!["approved","revision_requested"].includes(status)) throw new AppError("Choose an approval or revision decision.");
    if(feedback.trim().length<5) throw new AppError("Add useful feedback of at least five characters.");
    const rows=await asActor(service,()=>sql<{student_id:string;project_title:string;instructor_id:string|null}>(
      `select ps.student_id,p.title as project_title,c.instructor_id
       from project_submissions ps join portfolio_projects p on p.id=ps.project_id
       join courses c on c.slug=p.course_slug where ps.id=$1`,[submissionId],
    ));
    if(!rows.length) throw new AppError("Portfolio submission not found.");
    if(user.role==="instructor" && rows[0].instructor_id!==user.id) throw new AppError("You are not assigned to this course.");
    await asActor(service,()=>sql("update project_submissions set status=$2,feedback=$3,reviewed_at=now(),reviewed_by=$4 where id=$1",[submissionId,status,feedback.trim().slice(0,3000),user.id]));
    await notifyUser(rows[0].student_id,{kind:"grading",title:"Portfolio project reviewed",message:`${rows[0].project_title}: ${status==="approved"?"approved":"revision requested"}.`,href:"/student/growth"});
    await audit(user.name,"Reviewed portfolio project",rows[0].project_title);
    return {ok:true as const};
  }catch(error){return {ok:false as const,error:error instanceof Error?error.message:"Could not review submission."};}
}


export async function createCommunityReplyAction(postId:string,body:string){
  try{
    const user=await viewer();if(user.role!=="student")throw new AppError("Only learners can reply in the community.");
    if(body.trim().length<3)throw new AppError("Write a reply of at least three characters.");
    const rows=await asActor(service,()=>sql<{group_id:string}>("select group_id from community_posts where id=$1",[postId]));
    if(!rows.length)throw new AppError("Discussion not found.");
    const member=await asActor(service,()=>sql("select group_id from community_group_members where group_id=$1 and user_id=$2",[rows[0].group_id,user.id]));
    if(!member.length)throw new AppError("Join the group before replying.");
    await asActor(service,()=>sql("insert into community_replies(id,post_id,user_id,body) values($1,$2,$3,$4)",[nid(),postId,user.id,body.trim().slice(0,2000)]));
    return {ok:true as const};
  }catch(error){return {ok:false as const,error:error instanceof Error?error.message:"Could not post reply."};}
}
