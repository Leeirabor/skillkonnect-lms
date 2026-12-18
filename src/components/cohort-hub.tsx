"use client";

import { useState, useTransition } from "react";\nimport { useRouter } from "next/navigation";
import Link from "next/link";
import { formatDate, formatWhen } from "@/lib/format";
import { joinCohortAction, updateCohortStatusAction, assignCohortStaffAction, markCohortAttendanceAction, updateCohortSessionAction, createCohortSessionAction } from "@/server/cohort-actions";

type Cohort = {
  id:string; name:string; courseSlug:string; courseTitle:string; description:string; status:string;
  startsAt:string; endsAt:string; closesAt:string; capacity:number; learnerCount:number;
  instructorId:string; instructorName:string; managerId:string; managerName:string; timezone:string;
  schedule:{day:string;time:string;durationMinutes:number}[]; sessionCount:number; joined:boolean;
};
type Staff = {id:string;name:string;role:string};
type Roster = {cohortId:string;studentId:string;name:string};
type Attendance = {sessionId:string;studentId:string;status:string;note:string};
export function CohortHub({data,staff=[]}:{data:{role:string;cohorts:Cohort[];sessions:{id:string;cohortId:string;cohortName:string;title:string;startsAt:string;endsAt:string;location:string;meetingUrl:string;sessionType:string;timezone:string;notes:string}[];roster:Roster[];attendance:Attendance[]};staff?:Staff[]}) {
  const router=useRouter();\n  const [busy,start]=useTransition();
  const [message,setMessage]=useState("");
  const [attendanceValues,setAttendanceValues]=useState<Record<string,string>>({});
  const [sessionValues,setSessionValues]=useState<Record<string,{url:string;notes:string}>>({});
  const [instructors,setInstructors]=useState<Record<string,string>>({});
  const [managers,setManagers]=useState<Record<string,string>>({});
  const admin=["admin","course_manager"].includes(data.role);
  async function update(id:string,status:string){start(async()=>{const r=await updateCohortStatusAction(id,status);setMessage(r.ok?"Cohort updated.":r.error||"Update failed.");});}
  async function join(id:string){start(async()=>{const r=await joinCohortAction(id);setMessage(r.ok?"You have joined the cohort.":r.error||"Could not join.");});}
  async function assign(id:string){start(async()=>{const r=await assignCohortStaffAction(id,instructors[id]||"",managers[id]||"");setMessage(r.ok?"Cohort staff saved.":r.error||"Could not assign staff.");});}
  async function mark(sessionId:string,studentId:string){const key=sessionId+":"+studentId;start(async()=>{const r=await markCohortAttendanceAction(sessionId,studentId,attendanceValues[key]||"present");setMessage(r.ok?"Attendance saved.":r.error||"Could not save attendance.");});}

  function createSession(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();
    const form=event.currentTarget;
    const values=new FormData(form);
    start(async()=>{
      const r=await createCohortSessionAction({
        cohortId:String(values.get("cohortId")||""),title:String(values.get("title")||""),
        startsAtLocal:String(values.get("startsAtLocal")||""),durationMinutes:Number(values.get("durationMinutes")||90),
        location:String(values.get("location")||"Online"),sessionType:String(values.get("sessionType")||"live"),
        meetingUrl:String(values.get("meetingUrl")||""),notes:String(values.get("notes")||""),
      });
      setMessage(r.ok?"Session created and learners notified.":r.error||"Could not create session.");
      if(r.ok){form.reset();router.refresh();}
    });
  }
\n  async function saveSession(id:string,currentUrl:string,currentNotes:string){const v=sessionValues[id]||{url:currentUrl,notes:currentNotes};start(async()=>{const r=await updateCohortSessionAction(id,v.url,v.notes);setMessage(r.ok?"Session details saved.":r.error||"Could not save session.");});}
  return <div className="stack">
    {message?<p className="notice" role="status">{message}</p>:null}
    <div className="grid gap-3 sm:grid-cols-2">
      <article className="card"><p className="hint">Programmes</p><p className="font-display text-3xl">{data.cohorts.length}</p></article>
      <article className="card"><p className="hint">Scheduled live sessions</p><p className="font-display text-3xl">{data.sessions.length}</p></article>
    </div>
    <section className="stack">
      <h2 className="text-xl">Available cohorts</h2>
      {data.cohorts.map(c=><article key={c.id} className="card stack">
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-lg">{c.name}</h3><span className="badge badge-outline capitalize">{c.status}</span></div>
        <p>{c.courseTitle}</p><p className="hint">{c.description}</p>
        <div className="grid gap-2 text-sm sm:grid-cols-2">
          <p>Starts: {formatDate(c.startsAt)}</p><p>Ends: {formatDate(c.endsAt)}</p>
          <p>Enrolled: {c.learnerCount}/{c.capacity}</p><p>Instructor: {c.instructorName||"Awaiting assignment"}</p>
          <p>Timezone: {c.timezone}</p><p>Sessions planned: {c.sessionCount}</p>
        </div>
        <div><p className="font-semibold text-sm">Weekly schedule</p><ul className="list-disc pl-5 text-sm">{c.schedule.map((s,i)=><li key={i}>{s.day} · {s.time} WAT · {s.durationMinutes} minutes</li>)}</ul></div>
        <div className="flex flex-wrap gap-2">
          <Link className="btn btn-secondary" href={`/courses/${c.courseSlug}`}>View course</Link>
          {data.role==="student"&&!c.joined&&c.status==="active"?<button className="btn btn-primary" disabled={busy} onClick={()=>join(c.id)}>Join cohort</button>:null}
          {c.joined?<span className="badge badge-free">Joined</span>:null}
          {admin?<><button className="btn btn-secondary" disabled={busy} onClick={()=>update(c.id,c.status==="active"?"paused":"active")}>{c.status==="active"?"Pause":"Activate"}</button><button className="btn btn-secondary" disabled={busy} onClick={()=>update(c.id,"completed")}>Mark completed</button></>:null}
        </div>
        {data.role==="admin"?<div className="grid gap-2 sm:grid-cols-3">
          <label className="field"><span>Instructor</span><select value={instructors[c.id]??c.instructorId} onChange={e=>setInstructors(v=>({...v,[c.id]:e.target.value}))}><option value="">Unassigned</option>{staff.filter(s=>s.role==="instructor").map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
          <label className="field"><span>Cohort manager</span><select value={managers[c.id]??c.managerId} onChange={e=>setManagers(v=>({...v,[c.id]:e.target.value}))}><option value="">Unassigned</option>{staff.filter(s=>s.role==="course_manager"||s.role==="admin").map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
          <button className="btn btn-secondary self-end" disabled={busy} onClick={()=>assign(c.id)}>Save staff</button>
        </div>:null}
      </article>)}
    </section>

    {["admin","course_manager","instructor"].includes(data.role)?<section className="card stack">
      <div><h2 className="text-xl">Schedule a live session</h2><p className="hint">Create a dated class, workshop, assessment or office hour for one of your cohorts.</p></div>
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={createSession}>
        <label className="field sm:col-span-2"><span>Cohort</span><select name="cohortId" required defaultValue=""><option value="" disabled>Select a cohort</option>{data.cohorts.map(cohort=><option key={cohort.id} value={cohort.id}>{cohort.name}</option>)}</select></label>
        <label className="field sm:col-span-2"><span>Session title</span><input name="title" required minLength={3} maxLength={160} placeholder="e.g. Introduction to SQL"/></label>
        <label className="field"><span>Date and start time</span><input name="startsAtLocal" type="datetime-local" required/></label>
        <label className="field"><span>Duration (minutes)</span><input name="durationMinutes" type="number" min="15" max="480" defaultValue="90" required/></label>
        <label className="field"><span>Session type</span><select name="sessionType" defaultValue="live"><option value="live">Live class</option><option value="workshop">Workshop</option><option value="assessment">Assessment</option><option value="office_hours">Office hours</option></select></label>
        <label className="field"><span>Location</span><input name="location" defaultValue="Online" maxLength={160}/></label>
        <label className="field sm:col-span-2"><span>Meeting link (HTTPS, optional)</span><input name="meetingUrl" type="url" placeholder="https://meet.google.com/..."/></label>
        <label className="field sm:col-span-2"><span>Notes for learners (optional)</span><textarea name="notes" rows={2} maxLength={1000} placeholder="Preparation, topics or materials to bring."/></label>
        <div className="sm:col-span-2"><button className="btn btn-primary" type="submit" disabled={busy||data.cohorts.length===0}>{busy?"Saving…":"Create session"}</button></div>
      </form>
    </section>:null}
\n    <section className="stack"><h2 className="text-xl">{data.role==="student"?"My cohort timetable":"Cohort timetable and sessions"}</h2>
      {(data.role==="student"?data.sessions.filter(s=>new Date(s.endsAt).getTime()>=Date.now()):data.sessions).length?(data.role==="student"?data.sessions.filter(s=>new Date(s.endsAt).getTime()>=Date.now()):data.sessions).map(s=><article key={s.id} className="card"><p className="font-semibold">{s.title} · {s.cohortName}</p><p className="text-sm">{new Intl.DateTimeFormat("en-NG",{dateStyle:"medium",timeStyle:"short",timeZone:s.timezone}).format(new Date(s.startsAt))} – {new Intl.DateTimeFormat("en-NG",{timeStyle:"short",timeZone:s.timezone}).format(new Date(s.endsAt))} <span className="hint">({s.timezone})</span></p><p className="hint">{s.location}. {s.notes}</p>{s.meetingUrl?<a className="btn btn-secondary mt-2" href={s.meetingUrl} target="_blank" rel="noreferrer">Open meeting</a>:<p className="hint mt-2">Meeting link will be shared by the assigned instructor.</p>}{["admin","course_manager","instructor"].includes(data.role)?<div className="mt-3 border-t border-line pt-3 stack"><p className="font-semibold text-sm">Session details</p><label className="field"><span>Secure meeting URL (HTTPS)</span><input type="url" placeholder="https://" value={sessionValues[s.id]?.url??s.meetingUrl} onChange={e=>setSessionValues(v=>({...v,[s.id]:{url:e.target.value,notes:v[s.id]?.notes??s.notes}}))}/></label><label className="field"><span>Session notes</span><textarea value={sessionValues[s.id]?.notes??s.notes} onChange={e=>setSessionValues(v=>({...v,[s.id]:{url:v[s.id]?.url??s.meetingUrl,notes:e.target.value}}))}/></label><button className="btn btn-secondary" disabled={busy} onClick={()=>saveSession(s.id,s.meetingUrl,s.notes)}>Save session details</button></div>:null}{["admin","course_manager","instructor"].includes(data.role)?<div className="mt-3 border-t border-line pt-3"><p className="font-semibold text-sm">Attendance register</p>{data.roster.filter(p=>p.cohortId===s.cohortId).map(p=>{const key=s.id+":"+p.studentId;const current=data.attendance.find(a=>a.sessionId===s.id&&a.studentId===p.studentId)?.status||"unmarked";return <div className="flex flex-wrap items-center gap-2 py-2" key={p.studentId}><span className="min-w-32 flex-1 text-sm">{p.name} · {current}</span><select aria-label={"Attendance for "+p.name} value={attendanceValues[key]||"present"} onChange={e=>setAttendanceValues(v=>({...v,[key]:e.target.value}))}><option value="present">Present</option><option value="late">Late</option><option value="absent">Absent</option><option value="excused">Excused</option></select><button className="btn btn-secondary" disabled={busy} onClick={()=>mark(s.id,p.studentId)}>Save</button></div>})}{!data.roster.some(p=>p.cohortId===s.cohortId)?<p className="hint">No enrolled learners yet.</p>:null}</div>:null}</article>):<p className="hint">No sessions are scheduled yet. Your cohort timetable will appear here once sessions are added.</p>}
    </section>
  </div>;
}
