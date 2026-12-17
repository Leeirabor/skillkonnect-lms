-- Cohort delivery, career development, community and learner-success foundation.
-- Idempotent: safe to run once through the ordered migration runner.
alter table enrolments add column if not exists cohort_id text;

create table if not exists cohorts (
  id text primary key,
  name text not null,
  course_slug text not null references courses(slug) on delete restrict,
  instructor_id text references users(id) on delete set null,
  manager_id text references users(id) on delete set null,
  description text not null default '',
  status text not null default 'draft' check (status in ('draft','active','paused','completed','cancelled')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  enrolment_closes_at timestamptz not null,
  capacity integer not null default 25 check (capacity between 1 and 500),
  timezone text not null default 'Africa/Lagos',
  schedule jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (enrolment_closes_at <= starts_at)
);
create index if not exists cohorts_course_status_idx on cohorts(course_slug,status,starts_at);
create index if not exists cohorts_instructor_idx on cohorts(instructor_id);

create table if not exists cohort_sessions (
  id text primary key,
  cohort_id text not null references cohorts(id) on delete cascade,
  title text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  meeting_url text not null default '',
  location text not null default 'Online',
  session_type text not null default 'live' check (session_type in ('live','workshop','assessment','office_hours')),
  notes text not null default '',
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index if not exists cohort_sessions_time_idx on cohort_sessions(cohort_id,starts_at);

create table if not exists cohort_attendance (
  id text primary key,
  cohort_id text not null references cohorts(id) on delete cascade,
  session_id text not null references cohort_sessions(id) on delete cascade,
  student_id text not null references users(id) on delete cascade,
  status text not null check (status in ('present','late','absent','excused')),
  note text not null default '',
  marked_by text references users(id) on delete set null,
  marked_at timestamptz not null default now(),
  unique(session_id,student_id)
);
create index if not exists cohort_attendance_student_idx on cohort_attendance(student_id,marked_at desc);

create table if not exists learning_paths (
  id text primary key,
  slug text not null unique,
  title text not null,
  description text not null,
  career_goal text not null,
  skill_level text not null default 'beginner',
  estimated_weeks integer not null default 12,
  published boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists learning_path_courses (
  path_id text not null references learning_paths(id) on delete cascade,
  course_slug text not null references courses(slug) on delete cascade,
  position integer not null,
  primary key(path_id,course_slug),
  unique(path_id,position)
);

create table if not exists portfolio_projects (
  id text primary key,
  course_slug text not null references courses(slug) on delete cascade,
  title text not null,
  brief text not null,
  skills jsonb not null default '[]'::jsonb,
  evidence_guidance text not null default '',
  position integer not null default 1
);
create table if not exists project_submissions (
  id text primary key,
  project_id text not null references portfolio_projects(id) on delete cascade,
  student_id text not null references users(id) on delete cascade,
  summary text not null,
  repository_url text not null default '',
  demo_url text not null default '',
  evidence_url text not null default '',
  status text not null default 'submitted' check (status in ('submitted','reviewing','approved','revision_requested')),
  feedback text not null default '',
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by text references users(id) on delete set null,
  unique(project_id,student_id)
);

create table if not exists career_assessments (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  target_role text not null,
  skill_scores jsonb not null default '{}'::jsonb,
  readiness_score integer not null default 0 check (readiness_score between 0 and 100),
  recommendations jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create table if not exists mentorship_requests (
  id text primary key,
  student_id text not null references users(id) on delete cascade,
  mentor_id text references users(id) on delete set null,
  goal text not null,
  availability text not null default '',
  status text not null default 'requested' check (status in ('requested','matched','active','completed','declined')),
  created_at timestamptz not null default now()
);
create table if not exists community_groups (
  id text primary key,
  name text not null,
  description text not null default '',
  course_slug text references courses(slug) on delete set null,
  visibility text not null default 'enrolled' check (visibility in ('all_students','enrolled','cohort')),
  created_at timestamptz not null default now()
);
create table if not exists community_group_members (
  group_id text not null references community_groups(id) on delete cascade,
  user_id text not null references users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key(group_id,user_id)
);
create table if not exists community_posts (
  id text primary key,
  group_id text not null references community_groups(id) on delete cascade,
  user_id text not null references users(id) on delete cascade,
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);
create index if not exists community_posts_group_time_idx on community_posts(group_id,created_at desc);
create table if not exists community_replies (
  id text primary key,
  post_id text not null references community_posts(id) on delete cascade,
  user_id text not null references users(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);
create table if not exists learning_activity (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  activity_type text not null,
  reference_id text not null default '',
  occurred_at timestamptz not null default now()
);
create index if not exists learning_activity_user_time_idx on learning_activity(user_id,occurred_at desc);
create table if not exists learner_reminders (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  title text not null,
  body text not null default '',
  due_at timestamptz not null,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

alter table users add column if not exists low_bandwidth_mode boolean not null default false;
alter table users add column if not exists accessibility_preferences jsonb not null default '{}'::jsonb;

-- Add nine real course records: five instructor-led programme courses and four self-paced courses.
insert into courses (slug,title,summary,description,category,level,duration,formats,price_naira,subscription_eligible,owner,instructor_name,status,objectives,prerequisites,audience,boundaries,completion,skills_line)
values
('web-development-cohort','Web Development Career Programme','Build responsive websites and a portfolio using HTML, CSS, JavaScript and modern development workflows.','A practical instructor-led programme covering web foundations, responsive interfaces, JavaScript, Git and a portfolio-ready capstone.','Software Development','Beginner','8 weeks','["cohort"]'::jsonb,0,true,'leenkonnect','SkillKonnect','published','["Build responsive web pages","Write accessible HTML and CSS","Create interactive JavaScript experiences","Use Git and publish a portfolio project"]'::jsonb,'["Basic computer literacy"]'::jsonb,'Beginners preparing for junior web development roles.','This programme teaches front-end foundations; it does not guarantee employment or professional accreditation.','["Complete all modules","Pass the final assessment","Submit and pass the portfolio capstone"]'::jsonb,'HTML, CSS, JavaScript, Git, responsive design'),
('python-automation-cohort','Python and Automation Career Programme','Learn Python programming, scripting, APIs and practical workflow automation.','An instructor-led programme using practical exercises and projects to build Python confidence and automate everyday tasks.','Software Development','Beginner','8 weeks','["cohort"]'::jsonb,0,true,'leenkonnect','SkillKonnect','published','["Write Python programs","Work with files and APIs","Automate repeatable tasks","Build a documented automation project"]'::jsonb,'["Basic computer literacy"]'::jsonb,'Beginners and working professionals interested in automation.','This is an introductory applied programme, not an advanced software engineering qualification.','["Complete modules and quizzes","Submit automation labs","Pass the final project"]'::jsonb,'Python, scripting, APIs, automation'),
('data-analytics-cohort','Data Analytics Career Programme','Develop practical spreadsheet, SQL, data visualisation and reporting skills.','A guided programme in data cleaning, analysis, SQL and communicating insights through dashboards and a final portfolio case study.','Data and Analytics','Beginner','8 weeks','["cohort"]'::jsonb,0,true,'leenkonnect','SkillKonnect','published','["Clean and organise datasets","Query relational data with SQL","Build clear visual reports","Explain evidence-based insights"]'::jsonb,'["Basic computer literacy","Comfort with numbers"]'::jsonb,'Beginners, graduates and professionals moving into data roles.','Uses sample datasets and does not certify proficiency in a specific commercial BI platform.','["Complete practical exercises","Pass data interpretation assessment","Submit a final analysis report"]'::jsonb,'Spreadsheets, SQL, data cleaning, visualisation'),
('cloud-devops-cohort','Cloud and DevOps Foundations Programme','Understand cloud infrastructure, Linux, networking, deployment and DevOps practices.','An instructor-led technical programme introducing cloud concepts, Linux administration, networking, version control and deployment pipelines.','Cloud and Infrastructure','Beginner','8 weeks','["cohort"]'::jsonb,0,true,'leenkonnect','SkillKonnect','published','["Explain cloud service models","Use essential Linux commands","Understand networking fundamentals","Describe CI/CD and deployment workflows"]'::jsonb,'["Basic computer literacy"]'::jsonb,'Learners exploring cloud support, infrastructure and DevOps pathways.','Foundational learning only; cloud vendor certification exams are not included.','["Complete labs","Pass technical knowledge checks","Submit a deployment workflow project"]'::jsonb,'Cloud fundamentals, Linux, networking, CI/CD'),
('cybersecurity-practitioner-cohort','Cybersecurity Practitioner Programme','Build defensive security skills through safe labs, risk assessment and incident response exercises.','A guided cohort for learners who want to progress beyond basic security awareness into defensive operations, safe lab practice and security reporting.','Cybersecurity','Beginner','8 weeks','["cohort"]'::jsonb,0,true,'leenkonnect','SkillKonnect','published','["Identify common security risks","Apply basic defensive controls","Interpret security events","Write an incident response report"]'::jsonb,'["Basic computer literacy","Cybersecurity fundamentals recommended"]'::jsonb,'Learners interested in entry-level security operations.','All practical activities are restricted to authorised lab environments; no real-world intrusion exercises.','["Complete safe labs","Pass the security assessment","Submit an incident response capstone"]'::jsonb,'Security awareness, risk assessment, defensive operations'),
('networking-fundamentals-self-paced','Computer Networking Fundamentals','Learn IP addressing, network devices, troubleshooting and basic network design at your own pace.','A self-paced introduction to LANs, WANs, IP addressing, switching, routing and systematic troubleshooting.','Networking','Beginner','4 weeks','["self_paced"]'::jsonb,0,true,'leenkonnect','SkillKonnect','published','["Explain common network components","Understand IPv4 addressing","Troubleshoot basic connectivity","Draw a simple network diagram"]'::jsonb,'["Basic computer literacy"]'::jsonb,'Students and aspiring IT support technicians.','Vendor-neutral foundation; no vendor exam voucher included.','["Complete lessons","Pass the final quiz","Submit a basic network diagram"]'::jsonb,'Networking, IP addressing, troubleshooting'),
('ui-ux-design-self-paced','UI and UX Design Fundamentals','Learn user research, wireframing, interface design and usability testing.','A self-paced course that introduces user-centred design, accessible interfaces, wireframes, prototypes and usability feedback.','Design','Beginner','4 weeks','["self_paced"]'::jsonb,0,true,'leenkonnect','SkillKonnect','published','["Explain user-centred design","Create simple wireframes","Apply basic accessibility principles","Conduct a lightweight usability review"]'::jsonb,'["Basic computer literacy"]'::jsonb,'Beginners interested in digital product design.','Introductory design learning; advanced design software training is not included.','["Complete design exercises","Submit a prototype","Pass the final review"]'::jsonb,'UX research, wireframing, UI design, accessibility'),
('digital-productivity-self-paced','Digital Productivity and Collaboration','Use essential digital tools, cloud collaboration, file management and online safety effectively.','A practical self-paced course on productive digital work habits, collaboration tools, document workflows and safe online behaviour.','Digital Skills','Beginner','2 weeks','["self_paced"]'::jsonb,0,true,'leenkonnect','SkillKonnect','published','["Manage files and cloud documents","Collaborate online effectively","Use digital communication professionally","Apply safe digital practices"]'::jsonb,'[]'::jsonb,'Students, job seekers and small-business teams.','Covers general digital practices, not specific paid software certifications.','["Complete all lessons","Pass the knowledge check","Complete a digital workflow task"]'::jsonb,'Digital literacy, collaboration, online safety'),
('it-career-readiness-self-paced','IT Career Readiness and Professional Practice','Prepare for entry-level technology roles with CV, portfolio, interview and workplace skills.','A self-paced career preparation course covering role research, CV evidence, portfolios, interview preparation and professional communication.','Career Development','Beginner','2 weeks','["self_paced"]'::jsonb,0,true,'leenkonnect','SkillKonnect','published','["Identify suitable entry-level roles","Translate skills into CV evidence","Present portfolio work","Practise interview responses"]'::jsonb,'[]'::jsonb,'Learners preparing for internships, junior roles or career transitions.','Career guidance and practice only; no job placement guarantee.','["Complete readiness assessment","Submit a role-targeted CV","Complete a mock interview exercise"]'::jsonb,'CV writing, portfolio development, interview preparation')
on conflict (slug) do nothing;

-- Seed concise, structured curricula for all nine courses. Three lessons per module.
insert into modules(id,course_slug,title,week,outcome,position)
select x.id,x.slug,x.title,1,x.outcome,1 from (values
('wdc-m1','web-development-cohort','Web foundations and accessible structure','Create semantic page structure and understand how the browser renders a page.'),
('pya-m1','python-automation-cohort','Python foundations','Write and explain simple Python programs.'),
('dac-m1','data-analytics-cohort','Data foundations','Prepare a clean dataset for analysis.'),
('cdc-m1','cloud-devops-cohort','Infrastructure foundations','Understand core infrastructure and Linux concepts.'),
('cpc-m1','cybersecurity-practitioner-cohort','Defensive security foundations','Identify risks and explain basic defensive controls.'),
('net-m1','networking-fundamentals-self-paced','Networking essentials','Explain network components and addressing.'),
('ux-m1','ui-ux-design-self-paced','User-centred design','Translate a user need into a simple wireframe.'),
('dp-m1','digital-productivity-self-paced','Digital work essentials','Organise files and collaborate safely.'),
('cr-m1','it-career-readiness-self-paced','Career direction and evidence','Identify a target role and map skills to evidence.')
) as x(id,slug,title,outcome)
on conflict (id) do nothing;

insert into lessons(id,course_slug,module_id,title,minutes,kind,objective,paragraphs,video_minutes,lab_title,lab_file,lab_steps,check_prompt,check_answer,position,preview)
select x.id,x.slug,x.module_id,x.title,x.minutes,'reading',x.objective,to_jsonb(array[x.body]),null,x.lab_title,'',to_jsonb(array[x.lab_step]),x.check_prompt,x.check_answer,x.position,(x.position=1)
from (values
('wdc-l1','web-development-cohort','wdc-m1','How the web works',20,'Explain browsers, servers, requests and responses.','A browser requests resources from a server and renders HTML, CSS and JavaScript. Learn the role of each layer and inspect a simple page.','Web request map','Draw a request/response diagram for a page you visit.','What does HTML primarily describe?','The structure and meaning of page content.',1),
('wdc-l2','web-development-cohort','wdc-m1','Semantic HTML and accessibility',25,'Build meaningful page structure.','Use headings, landmarks, links, buttons and labels so people and assistive technologies can understand the interface.','Semantic page outline','Create a semantic outline for a small business homepage.','Which element is best for a primary page heading?','h1',2),
('wdc-l3','web-development-cohort','wdc-m1','CSS layout and responsive design',30,'Create layouts that adapt to different screens.','Practise spacing, typography, Flexbox, Grid and mobile-first breakpoints.','Responsive layout lab','Build a card layout that works on mobile and desktop.','What does mobile-first design mean?','Start with small-screen layout and progressively enhance.',3),
('pya-l1','python-automation-cohort','pya-m1','Python syntax and variables',20,'Write basic expressions and variables.','Learn values, variables, strings, numbers and readable code.','Python warm-up','Write a script that formats a learner welcome message.','Which keyword defines a function?','def',1),
('pya-l2','python-automation-cohort','pya-m1','Conditions and loops',25,'Control program flow.','Use if statements and loops to process repeated tasks.','Batch processing lab','Process a list of task names and report completed items.','Which loop iterates over items in a sequence?','for',2),
('pya-l3','python-automation-cohort','pya-m1','Functions and reusable code',30,'Organise code into reusable functions.','Define functions, parameters, return values and simple error handling.','Reusable helper lab','Create a function that validates a simple email-like string.','What does return do?','Sends a result back to the caller.',3),
('dac-l1','data-analytics-cohort','dac-m1','Questions, data and evidence',20,'Frame an answerable data question.','Distinguish a business question, dataset, measure and useful conclusion.','Question framing lab','Write three questions a small retailer could answer with sales data.','What should guide the choice of data?','The question and decision the analysis must support.',1),
('dac-l2','data-analytics-cohort','dac-m1','Cleaning a dataset',25,'Spot common data quality issues.','Check missing values, duplicates, inconsistent labels and data types before analysis.','Data quality checklist','Create a cleaning checklist for a sample customer table.','Why remove duplicate records?','They can distort counts and summary measures.',2),
('dac-l3','data-analytics-cohort','dac-m1','Summaries and visualisation',30,'Choose clear summaries and charts.','Use counts, totals, averages and appropriate charts to communicate patterns without misleading readers.','Insight card lab','Create one chart and write a two-sentence evidence-based insight.','What is a chart title for?','To communicate the measure and context clearly.',3),
('cdc-l1','cloud-devops-cohort','cdc-m1','Cloud computing concepts',20,'Explain cloud service models.','Explore shared responsibility, regions, compute, storage and networking at a vendor-neutral level.','Cloud map','Map a simple website to compute, storage and network services.','What is shared responsibility?','Provider and customer each have defined security duties.',1),
('cdc-l2','cloud-devops-cohort','cdc-m1','Linux command-line basics',25,'Navigate files and inspect processes.','Practise safe commands for listing files, reading text, checking disk and viewing processes.','Command-line practice','Document five safe commands and what each one does.','Which command lists directory contents?','ls',2),
('cdc-l3','cloud-devops-cohort','cdc-m1','Networking for cloud systems',30,'Understand basic connectivity.','Review DNS, IP addresses, ports, firewalls and how services communicate.','Connectivity map','Draw a simple web app network flow and identify trust boundaries.','What does DNS resolve?','Domain names to IP addresses.',3),
('cpc-l1','cybersecurity-practitioner-cohort','cpc-m1','Threats, assets and risk',20,'Describe basic risk concepts.','Identify assets, threats, vulnerabilities, likelihood and impact using safe fictional scenarios.','Risk register','Write three rows for a fictional small business risk register.','Risk is commonly considered using which two factors?','Likelihood and impact.',1),
('cpc-l2','cybersecurity-practitioner-cohort','cpc-m1','Identity and access basics',25,'Apply least privilege.','Explore strong authentication, account lifecycle, access reviews and least privilege.','Access review lab','Create a role-to-permission matrix for a small team.','What is least privilege?','Give only the access required to perform a task.',2),
('cpc-l3','cybersecurity-practitioner-cohort','cpc-m1','Incident response fundamentals',30,'Explain a safe incident response process.','Learn preparation, identification, containment, recovery and lessons learned.','Incident timeline','Write a response checklist for a suspected compromised account.','What is the first priority during incident response?','Protect people and contain harm while preserving evidence.',3),
('net-l1','networking-fundamentals-self-paced','net-m1','Network devices and topologies',20,'Identify common network components.','Understand routers, switches, access points, endpoints and common network layouts.','Device map','Draw a home or small-office network diagram.','Which device forwards traffic between networks?','Router',1),
('net-l2','networking-fundamentals-self-paced','net-m1','IP addressing basics',25,'Explain IPv4 addresses and subnets.','Learn addresses, private ranges, gateways and the purpose of subnet masks.','Addressing worksheet','Label network, host and gateway details in a sample diagram.','What is the role of a default gateway?','It forwards traffic to destinations outside the local network.',2),
('net-l3','networking-fundamentals-self-paced','net-m1','Troubleshooting connectivity',25,'Follow a systematic troubleshooting process.','Check physical links, addressing, DNS, routing and service availability in a safe order.','Troubleshooting checklist','Write a step-by-step checklist for a user who cannot reach a website.','Why test one change at a time?','To isolate the cause and avoid introducing new problems.',3),
('ux-l1','ui-ux-design-self-paced','ux-m1','Understand users and tasks',20,'Describe a user and their goal.','Use lightweight research questions and task flows to understand a design problem.','User interview guide','Write five neutral questions for a user interview.','What is the purpose of user research?','Understand user needs and context before designing.',1),
('ux-l2','ui-ux-design-self-paced','ux-m1','Wireframes and hierarchy',25,'Create a low-fidelity interface plan.','Use layout, labels, hierarchy and navigation to communicate structure before visual styling.','Wireframe exercise','Sketch a mobile sign-up flow with clear labels and feedback.','Why begin with low-fidelity wireframes?','To test structure and flow before polishing visuals.',2),
('ux-l3','ui-ux-design-self-paced','ux-m1','Usability and accessibility checks',25,'Review a design for usability.','Check keyboard access, contrast, labels, feedback and plain language.','Usability checklist','Review a simple form and list five improvements.','What does keyboard accessibility enable?','People can operate controls without a mouse.',3),
('dp-l1','digital-productivity-self-paced','dp-m1','File and cloud organisation',15,'Organise documents and folders.','Use consistent names, folders, versions and access permissions to keep work findable.','Folder structure lab','Propose a shared folder structure for a small project team.','Why use consistent file names?','They make files easier to identify, search and manage.',1),
('dp-l2','digital-productivity-self-paced','dp-m1','Online collaboration',20,'Collaborate with clear communication.','Choose appropriate channels, share documents safely and record decisions.','Team workflow','Write a short meeting note with actions and owners.','What should a useful action item include?','An owner and a clear next step or deadline.',2),
('dp-l3','digital-productivity-self-paced','dp-m1','Digital safety and privacy',20,'Apply basic digital safety habits.','Use unique passwords, MFA, careful sharing and cautious handling of personal data.','Safety checklist','Create a personal checklist for protecting online accounts.','What does MFA add?','An additional verification factor beyond a password.',3),
('cr-l1','it-career-readiness-self-paced','cr-m1','Choose a target role',20,'Select a realistic entry-level role.','Compare role descriptions and identify recurring skills, tools and evidence requirements.','Role analysis','Analyse two job descriptions and list five shared skills.','What is a useful way to choose a target role?','Compare interests and current skills with real role requirements.',1),
('cr-l2','it-career-readiness-self-paced','cr-m1','Build a skills-based CV',25,'Present evidence clearly.','Turn learning outcomes and projects into concise, truthful achievement statements.','CV evidence lab','Write three evidence-based CV bullets from completed work.','What makes a CV claim credible?','Specific evidence that can be explained or demonstrated.',2),
('cr-l3','it-career-readiness-self-paced','cr-m1','Portfolio and interview practice',25,'Present projects and practise interviews.','Prepare a project walkthrough, explain decisions and practise structured interview responses.','Interview practice','Record or write a response explaining one project and its impact.','What should a project walkthrough explain?','The problem, approach, decisions, result and lessons.',3)
) as x(id,slug,module_id,title,minutes,objective,body,lab_title,lab_step,check_prompt,check_answer,position)
on conflict (id) do nothing;

insert into assignments(id,course_slug,title,objective,instructions,due_days,resource_title,resource_file)
values
('wdc-capstone','web-development-cohort','Responsive business website capstone','Build and explain a responsive multi-page website.','["Create a semantic homepage and at least two supporting sections","Ensure the layout works on mobile and desktop","Include accessible labels and navigation","Submit a live demo or repository link with a short explanation"]'::jsonb,14,'',''),
('pya-capstone','python-automation-cohort','Useful workflow automation','Build a small Python script that automates a repeatable task.','["Describe the manual task and expected outcome","Write a Python script with functions and basic validation","Include example input and output","Submit source code and a short usage guide"]'::jsonb,14,'',''),
('dac-capstone','data-analytics-cohort','Business data insight report','Turn a sample dataset into a clear recommendation.','["Describe the business question","Document cleaning steps","Include summary tables or charts","Submit a short report with evidence-based recommendations"]'::jsonb,14,'',''),
('cdc-capstone','cloud-devops-cohort','Cloud deployment workflow plan','Design and document a basic application deployment workflow.','["Draw the application architecture","Describe network and access boundaries","Document build, test and deployment stages","Explain monitoring and rollback considerations"]'::jsonb,14,'',''),
('cpc-capstone','cybersecurity-practitioner-cohort','Defensive security assessment','Prepare a safe security assessment for a fictional organisation.','["Identify key assets and risks","Recommend proportionate defensive controls","Describe an incident response checklist","Submit a concise report and explain limitations"]'::jsonb,14,'',''),
('net-capstone','networking-fundamentals-self-paced','Small-office network design','Create a labelled network diagram and troubleshooting guide.','["Draw a small-office network","Label devices, IP ranges and gateway","Explain basic security boundaries","Submit the diagram and troubleshooting checklist"]'::jsonb,14,'',''),
('ux-capstone','ui-ux-design-self-paced','Accessible mobile sign-up prototype','Design and review a simple mobile sign-up flow.','["Describe the target user and task","Create a low-fidelity wireframe or prototype","Check labels, contrast and keyboard flow","Submit the prototype and usability notes"]'::jsonb,14,'',''),
('dp-capstone','digital-productivity-self-paced','Digital team workspace plan','Design a simple, secure collaboration workflow.','["Create a folder and naming convention","Define sharing permissions","Write a short team communication protocol","Submit a workflow guide"]'::jsonb,14,'',''),
('cr-capstone','it-career-readiness-self-paced','Entry-level IT job application pack','Prepare a realistic application pack for one target role.','["Choose a real entry-level role","Prepare a truthful role-targeted CV","Link to one portfolio project","Complete a written mock interview response"]'::jsonb,14,'','')
on conflict (id) do nothing;

insert into portfolio_projects(id,course_slug,title,brief,skills,evidence_guidance,position)
values
('wdc-project','web-development-cohort','Local business website','Create a responsive website for a fictional Nigerian small business.','["HTML","CSS","JavaScript","Accessibility"]'::jsonb,'Submit a public demo or repository link and explain your design decisions.',1),
('pya-project','python-automation-cohort','Routine task automation','Automate a repeatable file or reporting task using Python.','["Python","Functions","Validation","Documentation"]'::jsonb,'Submit source code, sample input/output and a short README.',1),
('dac-project','data-analytics-cohort','Retail performance insight','Analyse a sample retail dataset and present actionable findings.','["Data cleaning","SQL","Visualisation","Communication"]'::jsonb,'Submit a report, charts and a clear explanation of the limits of the data.',1),
('cdc-project','cloud-devops-cohort','Deployment architecture plan','Document a secure, basic deployment architecture for a sample web app.','["Cloud concepts","Linux","Networking","CI/CD"]'::jsonb,'Submit architecture diagram and deployment workflow documentation.',1),
('cpc-project','cybersecurity-practitioner-cohort','Small business security review','Prepare a defensive security review for a fictional organisation.','["Risk assessment","Access control","Incident response"]'::jsonb,'Submit a risk register and defensive recommendations. Do not test real systems.',1),
('net-project','networking-fundamentals-self-paced','Small-office network diagram','Design a simple network for a small office.','["IP addressing","Network devices","Troubleshooting"]'::jsonb,'Submit a labelled diagram and step-by-step troubleshooting guide.',1),
('ux-project','ui-ux-design-self-paced','Mobile sign-up flow','Create an accessible sign-up flow for a digital service.','["UX research","Wireframing","Accessibility"]'::jsonb,'Submit wireframes/prototype and a short usability review.',1),
('dp-project','digital-productivity-self-paced','Team collaboration workspace','Create a practical file and communication workflow.','["File management","Collaboration","Privacy"]'::jsonb,'Submit a folder map and team workflow guide.',1),
('cr-project','it-career-readiness-self-paced','Job application portfolio','Prepare a CV and project walkthrough for a target role.','["CV writing","Portfolio","Interview skills"]'::jsonb,'Submit a role-targeted CV and portfolio project link.',1)
on conflict (id) do nothing;

insert into quizzes(id,course_slug,title,pass_mark,note,questions)
values
('wdc-quiz','web-development-cohort','Web foundations knowledge check',70,'Pass mark: 70%.', '[{"id":"q1","prompt":"What does HTML describe?","kind":"multiple_choice","choices":[{"id":"a","text":"Page structure"},{"id":"b","text":"Database storage"}],"correctId":"a","explanation":"HTML describes the structure and meaning of content."}]'::jsonb),
('pya-quiz','python-automation-cohort','Python foundations knowledge check',70,'Pass mark: 70%.','[{"id":"q1","prompt":"Which keyword defines a function in Python?","kind":"multiple_choice","choices":[{"id":"a","text":"def"},{"id":"b","text":"func"}],"correctId":"a","explanation":"Python uses def to define a function."}]'::jsonb),
('dac-quiz','data-analytics-cohort','Data foundations knowledge check',70,'Pass mark: 70%.','[{"id":"q1","prompt":"Should data be checked for quality before analysis?","kind":"true_false","choices":[{"id":"true","text":"True"},{"id":"false","text":"False"}],"correctId":"true","explanation":"Quality checks help prevent misleading results."}]'::jsonb),
('cdc-quiz','cloud-devops-cohort','Cloud foundations knowledge check',70,'Pass mark: 70%.','[{"id":"q1","prompt":"What does DNS resolve?","kind":"multiple_choice","choices":[{"id":"a","text":"Domain names to IP addresses"},{"id":"b","text":"Passwords to usernames"}],"correctId":"a","explanation":"DNS resolves domain names to network addresses."}]'::jsonb),
('cpc-quiz','cybersecurity-practitioner-cohort','Defensive security knowledge check',70,'Pass mark: 70%.','[{"id":"q1","prompt":"Should practical security exercises use authorised lab environments?","kind":"true_false","choices":[{"id":"true","text":"True"},{"id":"false","text":"False"}],"correctId":"true","explanation":"Only test systems when you have explicit authorisation."}]'::jsonb),
('net-quiz','networking-fundamentals-self-paced','Networking knowledge check',70,'Pass mark: 70%.','[{"id":"q1","prompt":"Which device forwards traffic between networks?","kind":"multiple_choice","choices":[{"id":"a","text":"Router"},{"id":"b","text":"Monitor"}],"correctId":"a","explanation":"Routers forward traffic between networks."}]'::jsonb),
('ux-quiz','ui-ux-design-self-paced','UI and UX knowledge check',70,'Pass mark: 70%.','[{"id":"q1","prompt":"Should usability be tested with users?","kind":"true_false","choices":[{"id":"true","text":"True"},{"id":"false","text":"False"}],"correctId":"true","explanation":"Testing helps identify usability problems."}]'::jsonb),
('dp-quiz','digital-productivity-self-paced','Digital productivity knowledge check',70,'Pass mark: 70%.','[{"id":"q1","prompt":"What should a useful action item include?","kind":"multiple_choice","choices":[{"id":"a","text":"An owner and next step"},{"id":"b","text":"Only a vague topic"}],"correctId":"a","explanation":"Action items need clear ownership and a next step."}]'::jsonb),
('cr-quiz','it-career-readiness-self-paced','Career readiness knowledge check',70,'Pass mark: 70%.','[{"id":"q1","prompt":"Should CV claims be supported by evidence?","kind":"true_false","choices":[{"id":"true","text":"True"},{"id":"false","text":"False"}],"correctId":"true","explanation":"Credible CV statements should be truthful and demonstrable."}]'::jsonb)
on conflict (id) do nothing;

insert into learning_paths(id,slug,title,description,career_goal,skill_level,estimated_weeks)
values
('path-web','web-developer','Junior Web Developer','A guided progression from web fundamentals to a portfolio-ready website.','Junior Web Developer','beginner',16),
('path-it','it-support','IT Support Technician','Build practical networking, troubleshooting and professional support skills.','IT Support Technician','beginner',12),
('path-cloud','cloud-infrastructure','Cloud and Infrastructure Associate','Progress through networking, Linux and cloud foundations.','Cloud / Infrastructure Associate','beginner',16),
('path-security','cybersecurity','Entry-level Cybersecurity','Build defensive security knowledge and safe practical evidence.','Junior Security Analyst','beginner',16),
('path-data','data-analyst','Junior Data Analyst','Develop data cleaning, SQL, analysis and reporting skills.','Junior Data Analyst','beginner',16)
on conflict (id) do nothing;
insert into learning_path_courses(path_id,course_slug,position) values
('path-web','web-development-cohort',1),('path-it','it-support-helpdesk',1),('path-it','networking-fundamentals-self-paced',2),('path-cloud','networking-fundamentals-self-paced',1),('path-cloud','cloud-devops-cohort',2),('path-security','cybersecurity-fundamentals',1),('path-security','cybersecurity-practitioner-cohort',2),('path-data','data-analytics-cohort',1)
on conflict do nothing;

insert into community_groups(id,name,description,visibility) values
('community-general','SkillKonnect Learner Community','A moderated space for learner questions, peer encouragement and sharing progress.','all_students'),
('community-web','Web Development Study Group','Discuss web development exercises and portfolio projects.','enrolled'),
('community-career','Career Growth Circle','Share career preparation tips, portfolio feedback and job-search learning.','all_students')
on conflict (id) do nothing;

-- Five cohorts open for enrolment; start tomorrow in Africa/Lagos and run for eight weeks.
insert into cohorts(id,name,course_slug,description,status,starts_at,ends_at,enrolment_closes_at,capacity,timezone,schedule)
values
('cohort-web-2026-12','Web Development Cohort — Dec 2026','web-development-cohort','Instructor-led practical web development programme.','active',(((now() at time zone 'Africa/Lagos')::date + 1)::timestamp at time zone 'Africa/Lagos'),((((now() at time zone 'Africa/Lagos')::date + 57)::timestamp) at time zone 'Africa/Lagos'),(((now() at time zone 'Africa/Lagos')::date + 1)::timestamp at time zone 'Africa/Lagos'),25,'Africa/Lagos','[{"day":"Tuesday","time":"17:00","durationMinutes":90},{"day":"Thursday","time":"17:00","durationMinutes":90}]'::jsonb),
('cohort-python-2026-12','Python and Automation Cohort — Dec 2026','python-automation-cohort','Instructor-led Python and workflow automation programme.','active',(((now() at time zone 'Africa/Lagos')::date + 1)::timestamp at time zone 'Africa/Lagos'),((((now() at time zone 'Africa/Lagos')::date + 57)::timestamp) at time zone 'Africa/Lagos'),(((now() at time zone 'Africa/Lagos')::date + 1)::timestamp at time zone 'Africa/Lagos'),25,'Africa/Lagos','[{"day":"Monday","time":"17:00","durationMinutes":90},{"day":"Wednesday","time":"17:00","durationMinutes":90}]'::jsonb),
('cohort-data-2026-12','Data Analytics Cohort — Dec 2026','data-analytics-cohort','Instructor-led data analysis and reporting programme.','active',(((now() at time zone 'Africa/Lagos')::date + 1)::timestamp at time zone 'Africa/Lagos'),((((now() at time zone 'Africa/Lagos')::date + 57)::timestamp) at time zone 'Africa/Lagos'),(((now() at time zone 'Africa/Lagos')::date + 1)::timestamp at time zone 'Africa/Lagos'),25,'Africa/Lagos','[{"day":"Tuesday","time":"19:00","durationMinutes":90},{"day":"Friday","time":"17:00","durationMinutes":90}]'::jsonb),
('cohort-cloud-2026-12','Cloud and DevOps Cohort — Dec 2026','cloud-devops-cohort','Instructor-led cloud and infrastructure programme.','active',(((now() at time zone 'Africa/Lagos')::date + 1)::timestamp at time zone 'Africa/Lagos'),((((now() at time zone 'Africa/Lagos')::date + 57)::timestamp) at time zone 'Africa/Lagos'),(((now() at time zone 'Africa/Lagos')::date + 1)::timestamp at time zone 'Africa/Lagos'),25,'Africa/Lagos','[{"day":"Monday","time":"19:00","durationMinutes":90},{"day":"Thursday","time":"19:00","durationMinutes":90}]'::jsonb),
('cohort-security-2026-12','Cybersecurity Practitioner Cohort — Dec 2026','cybersecurity-practitioner-cohort','Instructor-led defensive cybersecurity programme using safe labs.','active',(((now() at time zone 'Africa/Lagos')::date + 1)::timestamp at time zone 'Africa/Lagos'),((((now() at time zone 'Africa/Lagos')::date + 57)::timestamp) at time zone 'Africa/Lagos'),(((now() at time zone 'Africa/Lagos')::date + 1)::timestamp at time zone 'Africa/Lagos'),25,'Africa/Lagos','[{"day":"Wednesday","time":"19:00","durationMinutes":90},{"day":"Saturday","time":"10:00","durationMinutes":90}]'::jsonb)
on conflict (id) do nothing;

-- Generate scheduled live sessions in the first two weeks for each cohort.
insert into cohort_sessions(id,cohort_id,title,starts_at,ends_at,location,session_type,notes)
select c.id || '-s' || d.n,c.id,
       'Live class ' || d.n,
       (((c.starts_at at time zone c.timezone)::date + d.day_offset) + d.start_time::time) at time zone c.timezone,
       ((((c.starts_at at time zone c.timezone)::date + d.day_offset) + d.start_time::time) at time zone c.timezone) + interval '90 minutes',
       'Online','live','Meeting details will be shared by the assigned instructor.'
from cohorts c join (values
  ('cohort-web-2026-12',1,4,'17:00'),('cohort-web-2026-12',2,6,'17:00'),('cohort-web-2026-12',3,11,'17:00'),('cohort-web-2026-12',4,13,'17:00'),
  ('cohort-python-2026-12',1,3,'17:00'),('cohort-python-2026-12',2,5,'17:00'),('cohort-python-2026-12',3,10,'17:00'),('cohort-python-2026-12',4,12,'17:00'),
  ('cohort-data-2026-12',1,4,'19:00'),('cohort-data-2026-12',2,7,'17:00'),('cohort-data-2026-12',3,11,'19:00'),('cohort-data-2026-12',4,14,'17:00'),
  ('cohort-cloud-2026-12',1,3,'19:00'),('cohort-cloud-2026-12',2,6,'19:00'),('cohort-cloud-2026-12',3,10,'19:00'),('cohort-cloud-2026-12',4,13,'19:00'),
  ('cohort-security-2026-12',1,1,'10:00'),('cohort-security-2026-12',2,5,'19:00'),('cohort-security-2026-12',3,8,'10:00'),('cohort-security-2026-12',4,12,'19:00')
) as d(cohort_id,n,day_offset,start_time) on c.id=d.cohort_id
on conflict (id) do nothing;

-- All tables are accessed only through the service actor; student-facing queries are scoped in server code.
do $$
declare t text;
begin
  foreach t in array array['cohorts','cohort_sessions','cohort_attendance','learning_paths','learning_path_courses','portfolio_projects','project_submissions','career_assessments','mentorship_requests','community_groups','community_group_members','community_posts','community_replies','learning_activity','learner_reminders'] loop
    execute format('alter table %I enable row level security',t);
    execute format('alter table %I force row level security',t);
    execute format('drop policy if exists %I on %I',t || '_service',t);
    execute format('create policy %I on %I for all using (current_setting(''app.role'',true) = ''service'') with check (current_setting(''app.role'',true) = ''service'')',t || '_service',t);
    execute format('grant select,insert,update,delete on %I to app_user',t);
  end loop;
end $$;
