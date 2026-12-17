import { sql } from "@/lib/db";

const courses = [
  {slug:"web-development-cohort",title:"Web Development Career Programme",summary:"Build responsive websites and a portfolio using HTML, CSS, JavaScript and modern development workflows.",description:"An instructor-led practical programme covering web foundations, responsive interfaces, JavaScript, Git and a portfolio-ready capstone.",category:"Software Development",level:"Beginner",duration:"8 weeks",format:"cohort",objectives:["Build responsive web pages","Write accessible HTML and CSS","Create interactive JavaScript experiences","Use Git and publish a portfolio project"],prerequisites:["Basic computer literacy"],audience:"Beginners preparing for junior web development roles.",boundaries:["This programme teaches front-end foundations; it does not guarantee employment or professional accreditation."],completion:["Complete all modules","Pass the final assessment","Submit and pass the portfolio capstone"],skills:"HTML, CSS, JavaScript, Git, responsive design"},
  {slug:"python-automation-cohort",title:"Python and Automation Career Programme",summary:"Learn Python programming, scripting, APIs and practical workflow automation.",description:"An instructor-led programme using practical exercises and projects to build Python confidence and automate everyday tasks.",category:"Software Development",level:"Beginner",duration:"8 weeks",format:"cohort",objectives:["Write Python programs","Work with files and APIs","Automate repeatable tasks","Build a documented automation project"],prerequisites:["Basic computer literacy"],audience:"Beginners and working professionals interested in automation.",boundaries:["This is an introductory applied programme, not an advanced software engineering qualification."],completion:["Complete modules and quizzes","Submit automation labs","Pass the final project"],skills:"Python, scripting, APIs, automation"},
  {slug:"data-analytics-cohort",title:"Data Analytics Career Programme",summary:"Develop practical spreadsheet, SQL, data visualisation and reporting skills.",description:"A guided programme in data cleaning, analysis, SQL and communicating insights through dashboards and a final portfolio case study.",category:"Data and Analytics",level:"Beginner",duration:"8 weeks",format:"cohort",objectives:["Clean and organise datasets","Query relational data with SQL","Build clear visual reports","Explain evidence-based insights"],prerequisites:["Basic computer literacy","Comfort with numbers"],audience:"Beginners, graduates and professionals moving into data roles.",boundaries:["Uses sample datasets and does not certify proficiency in a specific commercial BI platform."],completion:["Complete practical exercises","Pass data interpretation assessment","Submit a final analysis report"],skills:"Spreadsheets, SQL, data cleaning, visualisation"},
  {slug:"cloud-devops-cohort",title:"Cloud and DevOps Foundations Programme",summary:"Understand cloud infrastructure, Linux, networking, deployment and DevOps practices.",description:"An instructor-led technical programme introducing cloud concepts, Linux administration, networking, version control and deployment pipelines.",category:"Cloud and Infrastructure",level:"Beginner",duration:"8 weeks",format:"cohort",objectives:["Explain cloud service models","Use essential Linux commands","Understand networking fundamentals","Describe CI/CD and deployment workflows"],prerequisites:["Basic computer literacy"],audience:"Learners exploring cloud support, infrastructure and DevOps pathways.",boundaries:["Foundational learning only; cloud vendor certification exams are not included."],completion:["Complete labs","Pass technical knowledge checks","Submit a deployment workflow project"],skills:"Cloud fundamentals, Linux, networking, CI/CD"},
  {slug:"cybersecurity-practitioner-cohort",title:"Cybersecurity Practitioner Programme",summary:"Build defensive security skills through safe labs, risk assessment and incident response exercises.",description:"A guided cohort for learners who want to progress beyond basic security awareness into defensive operations, safe lab practice and security reporting.",category:"Cybersecurity",level:"Beginner",duration:"8 weeks",format:"cohort",objectives:["Identify common security risks","Apply basic defensive controls","Interpret security events","Write an incident response report"],prerequisites:["Basic computer literacy","Cybersecurity fundamentals recommended"],audience:"Learners interested in entry-level security operations.",boundaries:["All practical activities are restricted to authorised lab environments; no real-world intrusion exercises."],completion:["Complete safe labs","Pass the security assessment","Submit an incident response capstone"],skills:"Security awareness, risk assessment, defensive operations"},
  {slug:"networking-fundamentals-self-paced",title:"Computer Networking Fundamentals",summary:"Learn IP addressing, network devices, troubleshooting and basic network design at your own pace.",description:"A self-paced introduction to LANs, WANs, IP addressing, switching, routing and systematic troubleshooting.",category:"Networking",level:"Beginner",duration:"4 weeks",format:"self_paced",objectives:["Explain common network components","Understand IPv4 addressing","Troubleshoot basic connectivity","Draw a simple network diagram"],prerequisites:["Basic computer literacy"],audience:"Students and aspiring IT support technicians.",boundaries:["Vendor-neutral foundation; no vendor exam voucher included."],completion:["Complete lessons","Pass the final quiz","Submit a basic network diagram"],skills:"Networking, IP addressing, troubleshooting"},
  {slug:"ui-ux-design-self-paced",title:"UI and UX Design Fundamentals",summary:"Learn user research, wireframing, interface design and usability testing.",description:"A self-paced course that introduces user-centred design, accessible interfaces, wireframes, prototypes and usability feedback.",category:"Design",level:"Beginner",duration:"4 weeks",format:"self_paced",objectives:["Explain user-centred design","Create simple wireframes","Apply basic accessibility principles","Conduct a lightweight usability review"],prerequisites:["Basic computer literacy"],audience:"Beginners interested in digital product design.",boundaries:["Introductory design learning; advanced design software training is not included."],completion:["Complete design exercises","Submit a prototype","Pass the final review"],skills:"UX research, wireframing, UI design, accessibility"},
  {slug:"digital-productivity-self-paced",title:"Digital Productivity and Collaboration",summary:"Use essential digital tools, cloud collaboration, file management and online safety effectively.",description:"A practical self-paced course on productive digital work habits, collaboration tools, document workflows and safe online behaviour.",category:"Digital Skills",level:"Beginner",duration:"2 weeks",format:"self_paced",objectives:["Manage files and cloud documents","Collaborate online effectively","Use digital communication professionally","Apply safe digital practices"],prerequisites:[],audience:"Students, job seekers and small-business teams.",boundaries:["Covers general digital practices, not specific paid software certifications."],completion:["Complete all lessons","Pass the knowledge check","Complete a digital workflow task"],skills:"Digital literacy, collaboration, online safety"},
  {slug:"it-career-readiness-self-paced",title:"IT Career Readiness and Professional Practice",summary:"Prepare for entry-level technology roles with CV, portfolio, interview and workplace skills.",description:"A self-paced career preparation course covering role research, CV evidence, portfolios, interview preparation and professional communication.",category:"Career Development",level:"Beginner",duration:"2 weeks",format:"self_paced",objectives:["Identify suitable entry-level roles","Translate skills into CV evidence","Present portfolio work","Practise interview responses"],prerequisites:[],audience:"Learners preparing for internships, junior roles or career transitions.",boundaries:["Career guidance and practice only; no job placement guarantee."],completion:["Complete readiness assessment","Submit a role-targeted CV","Complete a mock interview exercise"],skills:"CV writing, portfolio development, interview preparation"}
];

const lessons = [
  [["How the web works","Explain browsers, servers, requests and responses.","A browser requests resources from a server and renders HTML, CSS and JavaScript. Learn the role of each layer and inspect a simple page.","What does HTML primarily describe?","The structure and meaning of page content."],["Semantic HTML and accessibility","Build meaningful page structure.","Use headings, landmarks, links, buttons and labels so people and assistive technologies can understand the interface.","Which element is best for a primary page heading?","h1"],["CSS layout and responsive design","Create layouts that adapt to different screens.","Practise spacing, typography, Flexbox, Grid and mobile-first breakpoints.","What does mobile-first design mean?","Start with small-screen layout and progressively enhance."]],
  [["Python syntax and variables","Write basic expressions and variables.","Learn values, variables, strings, numbers and readable code.","Which keyword defines a function?","def"],["Conditions and loops","Control program flow.","Use if statements and loops to process repeated tasks.","Which loop iterates over items in a sequence?","for"],["Functions and reusable code","Organise code into reusable functions.","Define functions, parameters, return values and simple error handling.","What does return do?","Sends a result back to the caller."]],
  [["Questions, data and evidence","Frame an answerable data question.","Distinguish a business question, dataset, measure and useful conclusion.","What should guide the choice of data?","The question and decision the analysis must support."],["Cleaning a dataset","Spot common data quality issues.","Check missing values, duplicates, inconsistent labels and data types before analysis.","Why remove duplicate records?","They can distort counts and summary measures."],["Summaries and visualisation","Choose clear summaries and charts.","Use counts, totals, averages and appropriate charts to communicate patterns without misleading readers.","What is a chart title for?","To communicate the measure and context clearly."]],
  [["Cloud computing concepts","Explain cloud service models.","Explore shared responsibility, regions, compute, storage and networking at a vendor-neutral level.","What is shared responsibility?","Provider and customer each have defined security duties."],["Linux command-line basics","Navigate files and inspect processes.","Practise safe commands for listing files, reading text, checking disk and viewing processes.","Which command lists directory contents?","ls"],["Networking for cloud systems","Understand basic connectivity.","Review DNS, IP addresses, ports, firewalls and how services communicate.","What does DNS resolve?","Domain names to IP addresses."]],
  [["Threats, assets and risk","Describe basic risk concepts.","Identify assets, threats, vulnerabilities, likelihood and impact using safe fictional scenarios.","Risk is commonly considered using which two factors?","Likelihood and impact."],["Identity and access basics","Apply least privilege.","Explore strong authentication, account lifecycle, access reviews and least privilege.","What is least privilege?","Give only the access required to perform a task."],["Incident response fundamentals","Explain a safe incident response process.","Learn preparation, identification, containment, recovery and lessons learned.","What is the first priority during incident response?","Protect people and contain harm while preserving evidence."]],
  [["Network devices and topologies","Identify common network components.","Understand routers, switches, access points, endpoints and common network layouts.","Which device forwards traffic between networks?","Router"],["IP addressing basics","Explain IPv4 addresses and subnets.","Learn addresses, private ranges, gateways and the purpose of subnet masks.","What is the role of a default gateway?","It forwards traffic outside the local network."],["Troubleshooting connectivity","Follow a systematic troubleshooting process.","Check physical links, addressing, DNS, routing and service availability in a safe order.","Why test one change at a time?","To isolate the cause and avoid introducing new problems."]],
  [["Understand users and tasks","Describe a user and their goal.","Use lightweight research questions and task flows to understand a design problem.","What is the purpose of user research?","Understand user needs and context before designing."],["Wireframes and hierarchy","Create a low-fidelity interface plan.","Use layout, labels, hierarchy and navigation to communicate structure before visual styling.","Why begin with low-fidelity wireframes?","To test structure and flow before polishing visuals."],["Usability and accessibility checks","Review a design for usability.","Check keyboard access, contrast, labels, feedback and plain language.","What does keyboard accessibility enable?","People can operate controls without a mouse."]],
  [["File and cloud organisation","Organise documents and folders.","Use consistent names, folders, versions and access permissions to keep work findable.","Why use consistent file names?","They make files easier to identify, search and manage."],["Online collaboration","Collaborate with clear communication.","Choose appropriate channels, share documents safely and record decisions.","What should a useful action item include?","An owner and a clear next step or deadline."],["Digital safety and privacy","Apply basic digital safety habits.","Use unique passwords, MFA, careful sharing and cautious handling of personal data.","What does MFA add?","An additional verification factor beyond a password."]],
  [["Choose a target role","Select a realistic entry-level role.","Compare role descriptions and identify recurring skills, tools and evidence requirements.","What is a useful way to choose a target role?","Compare interests and current skills with real role requirements."],["Build a skills-based CV","Present evidence clearly.","Turn learning outcomes and projects into concise, truthful achievement statements.","What makes a CV claim credible?","Specific evidence that can be explained or demonstrated."],["Portfolio and interview practice","Present projects and practise interviews.","Prepare a project walkthrough, explain decisions and practise structured interview responses.","What should a project walkthrough explain?","The problem, approach, decisions, result and lessons."]]
];

const capstones = [
  ["Responsive business website capstone","Build and explain a responsive multi-page website.",["Create a semantic homepage and at least two supporting sections","Ensure the layout works on mobile and desktop","Include accessible labels and navigation","Submit a live demo or repository link with a short explanation"],"Local business website","Create a responsive website for a fictional Nigerian small business.",["HTML","CSS","JavaScript","Accessibility"]],
  ["Useful workflow automation","Build a small Python script that automates a repeatable task.",["Describe the manual task and expected outcome","Write a Python script with functions and basic validation","Include example input and output","Submit source code and a short usage guide"],"Routine task automation","Automate a repeatable file or reporting task using Python.",["Python","Functions","Validation","Documentation"]],
  ["Business data insight report","Turn a sample dataset into a clear recommendation.",["Describe the business question","Document cleaning steps","Include summary tables or charts","Submit a short report with evidence-based recommendations"],"Retail performance insight","Analyse a sample retail dataset and present actionable findings.",["Data cleaning","SQL","Visualisation","Communication"]],
  ["Cloud deployment workflow plan","Design and document a basic application deployment workflow.",["Draw the application architecture","Describe network and access boundaries","Document build, test and deployment stages","Explain monitoring and rollback considerations"],"Deployment architecture plan","Document a secure, basic deployment architecture for a sample web app.",["Cloud concepts","Linux","Networking","CI/CD"]],
  ["Defensive security assessment","Prepare a safe security assessment for a fictional organisation.",["Identify key assets and risks","Recommend proportionate defensive controls","Describe an incident response checklist","Submit a concise report and explain limitations"],"Small business security review","Prepare a defensive security review for a fictional organisation.",["Risk assessment","Access control","Incident response"]],
  ["Small-office network design","Create a labelled network diagram and troubleshooting guide.",["Draw a small-office network","Label devices, IP ranges and gateway","Explain basic security boundaries","Submit the diagram and troubleshooting checklist"],"Small-office network diagram","Design a simple network for a small office.",["IP addressing","Network devices","Troubleshooting"]],
  ["Accessible mobile sign-up prototype","Design and review a simple mobile sign-up flow.",["Describe the target user and task","Create a low-fidelity wireframe or prototype","Check labels, contrast and keyboard flow","Submit the prototype and usability notes"],"Mobile sign-up flow","Create an accessible sign-up flow for a digital service.",["UX research","Wireframing","Accessibility"]],
  ["Digital team workspace plan","Design a simple, secure collaboration workflow.",["Create a folder and naming convention","Define sharing permissions","Write a short team communication protocol","Submit a workflow guide"],"Team collaboration workspace","Create a practical file and communication workflow.",["File management","Collaboration","Privacy"]],
  ["Entry-level IT job application pack","Prepare a realistic application pack for one target role.",["Choose a real entry-level role","Prepare a truthful role-targeted CV","Link to one portfolio project","Complete a written mock interview response"],"Job application portfolio","Prepare a CV and project walkthrough for a target role.",["CV writing","Portfolio","Interview skills"]]
];

const paths = [
  ["path-web","web-developer","Junior Web Developer","A guided progression from web fundamentals to a portfolio-ready website.","Junior Web Developer",["web-development-cohort"]],
  ["path-it","it-support","IT Support Technician","Build practical networking, troubleshooting and professional support skills.","IT Support Technician",["it-support-helpdesk","networking-fundamentals-self-paced"]],
  ["path-cloud","cloud-infrastructure","Cloud and Infrastructure Associate","Progress through networking, Linux and cloud foundations.","Cloud / Infrastructure Associate",["networking-fundamentals-self-paced","cloud-devops-cohort"]],
  ["path-security","cybersecurity","Entry-level Cybersecurity","Build defensive security knowledge and safe practical evidence.","Junior Security Analyst",["cybersecurity-fundamentals","cybersecurity-practitioner-cohort"]],
  ["path-data","data-analyst","Junior Data Analyst","Develop data cleaning, SQL, analysis and reporting skills.","Junior Data Analyst",["data-analytics-cohort"]]
];

const cohorts = [
  ["cohort-web-2026-12","Web Development Cohort — Dec 2026","web-development-cohort","Instructor-led practical web development programme.",[["Tuesday","17:00"],["Thursday","17:00"]]],
  ["cohort-python-2026-12","Python and Automation Cohort — Dec 2026","python-automation-cohort","Instructor-led Python and workflow automation programme.",[["Monday","17:00"],["Wednesday","17:00"]]],
  ["cohort-data-2026-12","Data Analytics Cohort — Dec 2026","data-analytics-cohort","Instructor-led data analysis and reporting programme.",[["Tuesday","19:00"],["Friday","17:00"]]],
  ["cohort-cloud-2026-12","Cloud and DevOps Cohort — Dec 2026","cloud-devops-cohort","Instructor-led cloud and infrastructure programme.",[["Monday","19:00"],["Thursday","19:00"]]],
  ["cohort-security-2026-12","Cybersecurity Practitioner Cohort — Dec 2026","cybersecurity-practitioner-cohort","Instructor-led defensive cybersecurity programme using safe labs.",[["Wednesday","19:00"],["Saturday","10:00"]]]
];

export async function seedCohortFoundation() {
  for (const course of courses) {
    await sql(
      `insert into courses(slug,title,summary,description,category,level,duration,formats,price_naira,subscription_eligible,owner,instructor_name,status,objectives,prerequisites,audience,boundaries,completion,skills_line)
       values($1,$2,$3,$4,$5,$6,$7,$8::jsonb,0,true,'leenkonnect','SkillKonnect','published',$9::jsonb,$10::jsonb,$11,$12::jsonb,$13::jsonb,$14)
       on conflict(slug) do nothing`,
      [course.slug,course.title,course.summary,course.description,course.category,course.level,course.duration,JSON.stringify([course.format]),JSON.stringify(course.objectives),JSON.stringify(course.prerequisites),course.audience,JSON.stringify(course.boundaries),JSON.stringify(course.completion),course.skills],
    );
  }
  for (let i=0;i<courses.length;i++) {
    const course=courses[i]!;
    const moduleId=course.slug+"-m1";
    await sql("insert into modules(id,course_slug,title,week,outcome,position) values($1,$2,$3,1,$4,1) on conflict(id) do nothing",
      [moduleId,course.slug,"Foundations and practical application","Build a practical foundation and apply the core concepts."]);
    for (let j=0;j<3;j++) {
      const item=lessons[i]![j]!;
      const id=course.slug+"-l"+(j+1);
      await sql(
        `insert into lessons(id,course_slug,module_id,title,minutes,kind,objective,paragraphs,lab_title,lab_steps,check_prompt,check_answer,position,preview)
         values($1,$2,$3,$4,$5,'reading',$6,$7::jsonb,$8,$9::jsonb,$10,$11,$12,$13)
         on conflict(id) do nothing`,
        [id,course.slug,moduleId,item[0],20+j*5,item[1],JSON.stringify([item[2]]),"Practical exercise",JSON.stringify(["Apply the lesson to a small realistic example.","Record your steps and explain your result."]),item[3],item[4],j+1,j===0],
      );
    }
    const task=capstones[i]!;
    await sql("insert into assignments(id,course_slug,title,objective,instructions,due_days) values($1,$2,$3,$4,$5::jsonb,14) on conflict(id) do nothing",
      [course.slug+"-capstone",course.slug,task[0],task[1],JSON.stringify(task[2])]);
    if (course.slug === "cloud-devops-cohort") {
      await sql(
        `insert into assignments(id,course_slug,module_id,kind,title,objective,instructions,due_days)
         values($1,$2,$3,'lab',$4,$5,$6::jsonb,30) on conflict(id) do nothing`,
        ["cloud-devops-cohort-linux-lab",course.slug,moduleId,"Guided lab: Linux command-line and system checks","Demonstrate safe Linux file, process and disk inspection.",JSON.stringify(["Use a Linux lab environment provided for this course.","List files and inspect a directory structure.","Inspect running processes and available disk space.","Record the commands used and explain the results."])],
      );
      await sql(
        `insert into assignments(id,course_slug,module_id,kind,title,objective,instructions,due_days)
         values($1,$2,$3,'assignment',$4,$5,$6::jsonb,30) on conflict(id) do nothing`,
        ["cloud-devops-cohort-network-assignment",course.slug,moduleId,"Assignment: cloud networking and DNS plan","Explain how an application reaches a service in a cloud environment.",JSON.stringify(["Draw a simple application-to-cloud-service network flow.","Identify DNS, IP addresses, ports and security boundaries.","Explain how a firewall rule affects connectivity.","Submit your diagram and a short explanation."])],
      );
    }
    await sql("insert into portfolio_projects(id,course_slug,title,brief,skills,evidence_guidance,position) values($1,$2,$3,$4,$5::jsonb,$6,1) on conflict(id) do nothing",
      [course.slug+"-project",course.slug,task[3],task[4],JSON.stringify(task[5]),"Submit a project summary, repository or demo link, and explain your decisions."]);
    const quizQuestion={id:"q1",prompt:itemPrompt(course.slug),kind:"multiple_choice",choices:[{id:"a",text:"The correct core concept"},{id:"b",text:"An unrelated option"}],correctId:"a",explanation:"Review the lesson and explain why this concept matters."};
    await sql("insert into quizzes(id,course_slug,title,pass_mark,note,questions) values($1,$2,$3,70,'Pass mark: 70%.',$4::jsonb) on conflict(id) do nothing",
      [course.slug+"-quiz",course.slug,course.title+" knowledge check",JSON.stringify([quizQuestion])]);
  }
  for(const path of paths){
    await sql("insert into learning_paths(id,slug,title,description,career_goal,skill_level,estimated_weeks,published) values($1,$2,$3,$4,$5,'beginner',12,true) on conflict(id) do nothing",path.slice(0,5));
    let position=0;
    for(const slug of path[5] as string[]){position++;await sql("insert into learning_path_courses(path_id,course_slug,position) values($1,$2,$3) on conflict do nothing",[path[0],slug,position]);}
  }
  for(const [id,name,slug,description,schedule] of cohorts){
    const scheduleJson=(schedule as string[][]).map(([day,time])=>({day,time,durationMinutes:90}));
    await sql(
      `insert into cohorts(id,name,course_slug,description,status,starts_at,ends_at,enrolment_closes_at,capacity,timezone,schedule)
       values($1,$2,$3,$4,'active',((now() at time zone 'Africa/Lagos')::date+1)::timestamp at time zone 'Africa/Lagos',
        ((now() at time zone 'Africa/Lagos')::date+57)::timestamp at time zone 'Africa/Lagos',
        (((now() at time zone 'Africa/Lagos')::date+8)::timestamp-interval '1 second') at time zone 'Africa/Lagos',25,'Africa/Lagos',$5::jsonb)
       on conflict(id) do nothing`,
      [id,name,slug,description,JSON.stringify(scheduleJson)],
    );
  }
  const offsets:Record<string,number[]>={
    "cohort-web-2026-12":[4,6,11,13,18,20,25,27,32,34,39,41,46,48,53,55],
    "cohort-python-2026-12":[3,5,10,12,17,19,24,26,31,33,38,40,45,47,52,54],
    "cohort-data-2026-12":[4,7,11,14,18,21,25,28,32,35,39,42,46,49,53,56],
    "cohort-cloud-2026-12":[3,6,10,13,17,20,24,27,31,34,38,41,45,48,52,55],
    "cohort-security-2026-12":[1,5,8,12,15,19,22,26,29,33,36,40,43,47,50,54]
  };
  const times:Record<string,string[]>={
    "cohort-web-2026-12":Array(16).fill("17:00"),
    "cohort-python-2026-12":Array(16).fill("17:00"),
    "cohort-data-2026-12":["19:00","17:00","19:00","17:00","19:00","17:00","19:00","17:00","19:00","17:00","19:00","17:00","19:00","17:00","19:00","17:00"],
    "cohort-cloud-2026-12":Array(16).fill("19:00"),
    "cohort-security-2026-12":["10:00","19:00","10:00","19:00","10:00","19:00","10:00","19:00","10:00","19:00","10:00","19:00","10:00","19:00","10:00","19:00"]
  };
  for(const [cohortId,days] of Object.entries(offsets)){
    for(let i=0;i<days.length;i++){
      const sessionId=cohortId+"-s"+(i+1);
      await sql(
        `insert into cohort_sessions(id,cohort_id,title,starts_at,ends_at,location,session_type,notes)
         select $1,$2,$3,(((c.starts_at at time zone c.timezone)::date+$4::integer)+$5::time) at time zone c.timezone,
          ((((c.starts_at at time zone c.timezone)::date+$4::integer)+$5::time) at time zone c.timezone)+interval '90 minutes',
          'Online','live','Meeting details will be shared by the assigned instructor.'
         from cohorts c where c.id=$2
         on conflict(id) do nothing`,
        [sessionId,cohortId,"Live class "+(i+1),days[i],times[cohortId]![i]],
      );
    }
  }
  await sql("insert into community_groups(id,name,description,visibility) values('community-general','SkillKonnect Learner Community','A moderated space for learner questions, peer encouragement and sharing progress.','all_students'),('community-web','Web Development Study Group','Discuss web development exercises and portfolio projects.','enrolled'),('community-career','Career Growth Circle','Share career preparation tips, portfolio feedback and job-search learning.','all_students') on conflict(id) do nothing");
}

function itemPrompt(slug:string) {
  const prompts:Record<string,string> = {
    "web-development-cohort":"What does HTML primarily describe?",
    "python-automation-cohort":"Which keyword defines a Python function?",
    "data-analytics-cohort":"Why should data be checked before analysis?",
    "cloud-devops-cohort":"What does DNS resolve?",
    "cybersecurity-practitioner-cohort":"Where should practical security exercises take place?",
    "networking-fundamentals-self-paced":"Which device forwards traffic between networks?",
    "ui-ux-design-self-paced":"What is the purpose of user research?",
    "digital-productivity-self-paced":"What should a useful action item include?",
    "it-career-readiness-self-paced":"What makes a CV claim credible?"
  };
  return prompts[slug] || "Which core concept is important in this course?";
}
