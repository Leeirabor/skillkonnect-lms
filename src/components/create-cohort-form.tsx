"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createCohortAction } from "@/server/cohort-admin-actions";

type CourseOption = {slug:string;title:string};

export function CreateCohortForm({courses}:{courses:CourseOption[]}) {
  const router = useRouter();
  const [open,setOpen] = useState(false);
  const [busy,start] = useTransition();
  const [message,setMessage] = useState("");
  const [error,setError] = useState(false);

  function submit(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    start(async () => {
      const result = await createCohortAction({
        name:String(values.get("name")||""),
        courseSlug:String(values.get("courseSlug")||""),
        description:String(values.get("description")||""),
        startsAt:String(values.get("startsAt")||""),
        endsAt:String(values.get("endsAt")||""),
        enrolmentClosesAt:String(values.get("enrolmentClosesAt")||""),
        capacity:Number(values.get("capacity")||25),
        timezone:String(values.get("timezone")||"Africa/Lagos"),
      });
      setError(!result.ok);
      setMessage(result.ok ? "Cohort created as Draft. Review it and activate it when ready." : result.error);
      if(result.ok) {
        form.reset();
        setOpen(false);
        router.refresh();
      }
    });
  }

  return <section className="card stack">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-xl">Create a cohort</h2><p className="hint">Set up a new programme group, then assign its staff below.</p></div>
      <button type="button" className="btn btn-primary" onClick={()=>{setOpen(v=>!v);setMessage("");}}>{open?"Close form":"Create cohort"}</button>
    </div>
    {open ? <form className="grid gap-3 sm:grid-cols-2" onSubmit={submit}>
      <label className="field sm:col-span-2"><span>Cohort name</span><input name="name" required minLength={3} maxLength={120} placeholder="e.g. Cloud and DevOps — January 2027"/></label>
      <label className="field sm:col-span-2"><span>Course</span><select name="courseSlug" required defaultValue=""><option value="" disabled>Select a published cohort course</option>{courses.map(course=><option key={course.slug} value={course.slug}>{course.title}</option>)}</select></label>
      <label className="field sm:col-span-2"><span>Description (optional)</span><textarea name="description" maxLength={1000} rows={2} placeholder="Briefly describe this cohort."/></label>
      <label className="field"><span>Start date</span><input name="startsAt" type="date" required/></label>
      <label className="field"><span>End date</span><input name="endsAt" type="date" required/></label>
      <label className="field"><span>Enrolment closes</span><input name="enrolmentClosesAt" type="date" required/></label>
      <label className="field"><span>Maximum learners</span><input name="capacity" type="number" min="1" max="500" defaultValue="25" required/></label>
      <label className="field sm:col-span-2"><span>Timezone</span><input name="timezone" defaultValue="Africa/Lagos" required/></label>
      <div className="sm:col-span-2 flex flex-wrap items-center gap-2"><button className="btn btn-primary" type="submit" disabled={busy||courses.length===0}>{busy?"Creating…":"Save cohort as Draft"}</button><p className="hint">New cohorts stay hidden from enrolment until Admin activates them.</p></div>
      {courses.length===0?<p className="hint sm:col-span-2">No published cohort-based courses are available. Publish a course with cohort delivery first.</p>:null}
    </form>:null}
    {message?<p role="status" className={error?"error":"notice"}>{message}</p>:null}
  </section>;
}
