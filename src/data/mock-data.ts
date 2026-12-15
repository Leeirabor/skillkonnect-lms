/**
 * SAMPLE DATA — the only module the interface reads content from.
 *
 * Swap these exports for Supabase queries when the real app is built.
 * Pages should import from here (or from helpers that only call here),
 * not from scattered JSON files.
 *
 * Nothing in this file is a live enrolment, payment, statistic or testimonial.
 * Prices are examples. Learner names are fictional. Elisha Irabor is named
 * because the approved curricula were received from him; the email and
 * account are still sample data.
 */

import { curricula, lessonIds } from "./curriculum";
import type {
  AppUser,
  Assignment,
  Attendance,
  AuditEntry,
  Certificate,
  Cohort,
  Course,
  Enrolment,
  FaqItem,
  InstructorApplication,
  MetricGroup,
  Person,
  Plan,
  PortfolioItem,
  Post,
  Quiz,
  Submission,
  SupportRequest,
  Transaction,
} from "./types";

export { curricula, lessonIds };
export type * from "./types";

export const PRICE_NOTE =
  "Prices with a naira amount are examples for this prototype, not a published price list.";

export const PASS_MARK = 70;

export const SPLIT = { instructorPercent: 70, platformPercent: 30 } as const;

export const PROTOTYPE_DATE_LABEL = "15 Dec 2026";

export const brand = {
  name: "SkillKonnect",
  tagline: "Learn. Build. Grow.",
  subline: "Your pathway into technology.",
  companyLine: "A Leenkonnect company",
  owner: "Leenkonnect Solutions",
  site: "skillkonnect.com",
  market: "Nigeria",
  whatsappLabel: "Join our WhatsApp community",
  whatsappUrl: "https://www.whatsapp.com/",
  whatsappNote:
    "Placeholder. The general community stays on WhatsApp and is not hosted in the app. Replace this with the real invite link before launch.",
};

export const refunds = {
  selfPaced:
    "Self-paced courses: a full refund within 7 days if you are under 20% complete and no certificate has been issued.",
  cohort:
    "Cohorts: a full refund up to 7 days before the start, 50% until the end of week 1, and one free transfer to a later cohort.",
  subscription:
    "Subscriptions: cancel any time to stop the next renewal. A period that has already started is not refunded, except for a billing error.",
};

export const lateRule =
  "Late assignments lose 10% of the mark per day. Nothing is accepted after 3 days. This is a placeholder rule for the prototype.";

export const videoNote =
  "Lessons are mainly text and downloadable lab guides, so they stay usable on a small data plan. When a lesson has a video, it defaults to 480p. 720p is available. While it plays, your email is shown as a faint moving watermark. This prototype does not stream a video file.";

export const categories = [
  "IT support",
  "Cybersecurity",
  "Data",
  "Networking",
  "Cloud",
  "Software development",
  "UI/UX design",
] as const;

export const plans: Plan[] = [
  {
    id: "monthly",
    name: "Monthly",
    priceNaira: 2000,
    interval: "each month",
    detail: "Cancel any time. The current month is not refunded, except for a billing error.",
  },
  {
    id: "annual",
    name: "Annual",
    priceNaira: 18000,
    interval: "each year",
    detail: "Billed once a year. Cancel any time to stop the next renewal.",
  },
];

export const people: Person[] = [
  {
    id: "elisha",
    name: "Elisha Irabor",
    email: "elisha.irabor@example.com",
    roleLabel: "Instructor, Leenkonnect",
    location: "Nigeria",
    bio: "Teaches the beginner IT support and cybersecurity courses. Background used in the lessons includes Windows endpoint support, Microsoft 365, Entra ID and Intune at a support level, ticketing and IT operations. This is a sample account.",
  },
  {
    id: "tunde",
    name: "Tunde Adeyemi",
    email: "tunde.adeyemi@example.com",
    roleLabel: "Outside instructor",
    location: "Ibadan",
    bio: "Sample outside instructor. Approved in this prototype to teach one paid example course. Not a real profile.",
  },
  {
    id: "ada",
    name: "Ada Okafor",
    email: "ada.okafor@example.com",
    roleLabel: "Student",
    location: "Lagos",
    bio: "Sample learner used for the student screens. Fictional.",
  },
];

export const courses: Course[] = [
  {
    slug: "it-support-helpdesk",
    title: "IT Support and Helpdesk for Beginners",
    summary:
      "Learn how professional IT support works, then practise tickets, Windows checks and calm communication.",
    description:
      "A four-week beginner course for people who want to handle common workplace support issues. You learn to receive a problem, investigate it in a safe order, document the work and escalate when you should. Self-paced study is the first release. A cohort with one live session a week is shown as phase 2.",
    category: "IT support",
    level: "Beginner",
    duration: "4 weeks",
    formats: ["self_paced", "cohort"],
    priceNaira: 0,
    subscriptionEligible: true,
    owner: "leenkonnect",
    instructorId: "elisha",
    status: "published",
    audience:
      "Beginners and young professionals who already have basic computer skills and want entry-level IT support readiness.",
    prerequisites: ["Basic computer skills. You can use a keyboard, a browser and files."],
    objectives: [
      "Explain how IT support, the helpdesk and the lines of support fit together.",
      "Troubleshoot a Windows workstation and common connectivity complaints in a safe order.",
      "Support everyday Microsoft 365 user problems at a junior level.",
      "Write ticket notes, a knowledge-base article and an onboarding checklist.",
      "Communicate professionally and escalate with a clear record.",
    ],
    boundaries: [
      "Linux, macOS and server administration are out of scope.",
      "Active Directory Domain Services, PowerShell and advanced networking are out of scope.",
      "Advanced Intune and advanced Entra ID are out of scope. You only need them at a support level.",
    ],
    completion: [
      "Complete the required lessons.",
      "Score at least 70% on the required quizzes.",
      "Submit the required assignments, including the capstone, and receive a grade.",
      "A certificate is issued only after those rules are met. Buying or joining the course does not issue one.",
    ],
  },
  {
    slug: "cybersecurity-fundamentals",
    title: "Cybersecurity Fundamentals for Beginners",
    summary:
      "Learn how security works in an organisation: threats, accounts, devices, data and what to do when something goes wrong.",
    description:
      "A four-week beginner course. You learn to recognise common threats, protect accounts and devices, handle information with care and report an incident. Practical exercises stay in controlled scenarios. Offensive security is out of scope. The first release is self-paced.",
    category: "Cybersecurity",
    level: "Beginner",
    duration: "4 weeks",
    formats: ["self_paced"],
    priceNaira: 0,
    subscriptionEligible: true,
    owner: "leenkonnect",
    instructorId: "elisha",
    status: "published",
    audience:
      "Beginners, and IT support staff who are starting to take on security responsibilities.",
    prerequisites: ["Basic computer literacy."],
    objectives: [
      "Explain confidentiality, integrity and availability, and the idea of a control.",
      "Recognise malware and social engineering, including phishing.",
      "Describe identity, access, network, endpoint and data protection at a beginner level.",
      "Read a simple log and write an incident report a senior can use.",
    ],
    boundaries: [
      "No penetration testing, offensive exercises or exploit technique.",
      "Practical work stays safe, authorised and inside a controlled scenario or your own device.",
      "This course does not promise a job or an external certification.",
    ],
    completion: [
      "Complete the required lessons.",
      "Score at least 70% on the required quiz.",
      "Submit the capstone and receive a grade.",
      "A certificate is issued only when those rules are met.",
    ],
  },
  {
    slug: "spreadsheets-for-support",
    title: "Spreadsheets for Support Teams",
    summary: "A short paid example course, so checkout and the instructor share can be reviewed.",
    description:
      "An example course by an outside instructor. It is not one of the approved launch curricula. Individual purchase only. It is not included in the SkillKonnect subscription.",
    category: "Data",
    level: "Beginner",
    duration: "1 week",
    formats: ["self_paced"],
    priceNaira: 1500,
    subscriptionEligible: false,
    owner: "instructor",
    instructorId: "tunde",
    status: "published",
    audience: "Support staff who keep simple trackers.",
    prerequisites: ["You can open a spreadsheet."],
    objectives: ["Lay out a tracker so each row is one record.", "Check a sheet before you share it."],
    boundaries: ["Example content only. Not an approved curriculum."],
    completion: ["Complete the lessons and submit the short assignment."],
    exampleCourse: true,
  },
  {
    slug: "networking-basics",
    title: "Networking Basics for Support",
    summary: "Example draft. Not in the catalogue.",
    description: "A draft outline used on the instructor and course manager screens.",
    category: "Networking",
    level: "Beginner",
    duration: "3 weeks",
    formats: ["self_paced"],
    priceNaira: 0,
    subscriptionEligible: true,
    owner: "leenkonnect",
    instructorId: "elisha",
    status: "draft",
    audience: "Beginners.",
    prerequisites: ["IT Support and Helpdesk, or equivalent experience."],
    objectives: ["Describe a small office network well enough to escalate clearly."],
    boundaries: ["Draft only."],
    completion: ["Not set. The course cannot be published until the outline is complete."],
    exampleCourse: true,
  },
  {
    slug: "cloud-literacy",
    title: "Cloud Literacy for Beginners",
    summary: "Example course waiting for approval.",
    description: "Submitted by an applicant instructor. It stays out of the catalogue until a course manager publishes it.",
    category: "Cloud",
    level: "Beginner",
    duration: "2 weeks",
    formats: ["self_paced"],
    priceNaira: 0,
    subscriptionEligible: false,
    owner: "instructor",
    instructorId: "tunde",
    status: "under_review",
    audience: "Beginners.",
    prerequisites: ["Basic computer literacy."],
    objectives: ["Explain what a cloud service is in workplace language."],
    boundaries: ["Under review. Not an approved curriculum."],
    completion: ["To be confirmed at approval."],
    exampleCourse: true,
  },
  {
    slug: "intro-to-computers-2024",
    title: "Intro to Computers (2024)",
    summary: "Archived example. Hidden from the catalogue. Old enrolments remain on record.",
    description: "Retired course kept so staff can see an archived status and a historical enrolment.",
    category: "IT support",
    level: "Beginner",
    duration: "1 week",
    formats: ["self_paced"],
    priceNaira: 0,
    subscriptionEligible: false,
    owner: "leenkonnect",
    instructorId: "elisha",
    status: "archived",
    audience: "Past learners.",
    prerequisites: ["None."],
    objectives: ["Historical outline only."],
    boundaries: ["Archived."],
    completion: ["Closed."],
    exampleCourse: true,
  },
];

export const quizzes: Quiz[] = [
  {
    id: "it-week-1",
    courseSlug: "it-support-helpdesk",
    title: "Week 1 quiz",
    passMark: PASS_MARK,
    note: "The approved plan is about 15 to 20 questions. This sample has eight, so the pass and fail states are easy to review.",
    questions: [
      {
        id: "it1-q1",
        kind: "multiple_choice",
        prompt: "Which description best fits first-line support?",
        choices: [
          { id: "a", text: "The people who take the issue first, gather facts and fix common faults" },
          { id: "b", text: "The team that only manages servers" },
          { id: "c", text: "The finance team that approves purchases" },
        ],
        correctId: "a",
        explanation: "First-line is the front of the queue. Server administration is a different job.",
      },
      {
        id: "it1-q2",
        kind: "multiple_choice",
        prompt: "A user says only, 'My computer is broken.' What should you do first?",
        choices: [
          { id: "a", text: "Ask questions until you can state the problem" },
          { id: "b", text: "Reinstall Windows immediately" },
          { id: "c", text: "Replace the computer" },
        ],
        correctId: "a",
        explanation: "You identify the problem before you change the machine.",
      },
      {
        id: "it1-q3",
        kind: "true_false",
        prompt: "A hard disk drive and a solid-state drive are both storage, and an SSD is usually faster to read.",
        choices: [
          { id: "true", text: "True" },
          { id: "false", text: "False" },
        ],
        correctId: "true",
        explanation: "Both store files when the power is off. An SSD has no spinning platters and is usually faster.",
      },
      {
        id: "it1-q4",
        kind: "multiple_choice",
        prompt: "Which Windows tool shows what is using memory and the processor?",
        choices: [
          { id: "a", text: "Task Manager" },
          { id: "b", text: "Notepad" },
          { id: "c", text: "The calculator" },
        ],
        correctId: "a",
        explanation: "Task Manager is the first place to look when a machine feels busy.",
      },
      {
        id: "it1-q5",
        kind: "true_false",
        prompt: "Restart and shut down do the same thing on Windows.",
        choices: [
          { id: "true", text: "True" },
          { id: "false", text: "False" },
        ],
        correctId: "false",
        explanation: "Restart loads Windows again. Shut down turns the machine off. Ask which one the user did.",
      },
      {
        id: "it1-q6",
        kind: "multiple_choice",
        prompt: "What is a fair description of escalation?",
        choices: [
          { id: "a", text: "Hand the issue to someone with the right access or skill, and include your notes" },
          { id: "b", text: "Close the ticket because it is difficult" },
          { id: "c", text: "Ask the user to fix it with no further help" },
        ],
        correctId: "a",
        explanation: "Escalation is a handover, not an exit.",
      },
      {
        id: "it1-q7",
        kind: "multiple_choice",
        prompt: "A new starter needs an email account and nothing is broken. What kind of ticket is that?",
        choices: [
          { id: "a", text: "A service request" },
          { id: "b", text: "An incident, because it is urgent" },
          { id: "c", text: "A problem record, because it might happen again" },
        ],
        correctId: "a",
        explanation: "A standard ask is a service request. An incident is something broken or degraded.",
      },
      {
        id: "it1-q8",
        kind: "true_false",
        prompt: "You should document what you tried, including the checks that did not fix the fault.",
        choices: [
          { id: "true", text: "True" },
          { id: "false", text: "False" },
        ],
        correctId: "true",
        explanation: "The next person needs to know what has already been ruled out.",
      },
    ],
  },
  {
    id: "it-week-2",
    courseSlug: "it-support-helpdesk",
    title: "Week 2 quiz",
    passMark: PASS_MARK,
    note: "Five questions. You need at least 70% — four correct — to pass.",
    questions: [
      {
        id: "it2-q1",
        kind: "multiple_choice",
        prompt: "What does DNS do?",
        choices: [
          { id: "a", text: "Turns a name, such as a website, into an address" },
          { id: "b", text: "Prints documents" },
          { id: "c", text: "Replaces the need for a password" },
        ],
        correctId: "a",
        explanation: "DNS is the directory of names. It is not a security control by itself.",
      },
      {
        id: "it2-q2",
        kind: "true_false",
        prompt: "An address that starts 169.254 usually means the device did not get an address from DHCP.",
        choices: [
          { id: "true", text: "True" },
          { id: "false", text: "False" },
        ],
        correctId: "true",
        explanation: "Treat 169.254 as a clue that automatic addressing failed, then confirm it.",
      },
      {
        id: "it2-q3",
        kind: "multiple_choice",
        prompt: "One laptop cannot reach the internet. Everyone else in the room can. Where do you look first?",
        choices: [
          { id: "a", text: "That laptop: its adapter, Wi-Fi profile and settings" },
          { id: "b", text: "The building's internet line, before you look at the laptop" },
          { id: "c", text: "A full Windows reinstall" },
        ],
        correctId: "a",
        explanation: "A single device, when others work, points at that device first.",
      },
      {
        id: "it2-q4",
        kind: "true_false",
        prompt: "Being on the office LAN is the same thing as having internet access.",
        choices: [
          { id: "true", text: "True" },
          { id: "false", text: "False" },
        ],
        correctId: "false",
        explanation: "A device can be on the local network and still have no path out to the internet.",
      },
      {
        id: "it2-q5",
        kind: "multiple_choice",
        prompt: "Which tool asks DNS a question from Windows?",
        choices: [
          { id: "a", text: "nslookup" },
          { id: "b", text: "Notepad" },
          { id: "c", text: "Disk Cleanup" },
        ],
        correctId: "a",
        explanation: "nslookup queries DNS. ping checks whether a host answers.",
      },
    ],
  },
  {
    id: "cy-week-1",
    courseSlug: "cybersecurity-fundamentals",
    title: "Cybersecurity foundations quiz",
    passMark: PASS_MARK,
    questions: [
      {
        id: "cy1-q1",
        kind: "multiple_choice",
        prompt: "In the CIA triad, what does the A stand for?",
        choices: [
          { id: "a", text: "Availability" },
          { id: "b", text: "Authorisation" },
          { id: "c", text: "Antivirus" },
        ],
        correctId: "a",
        explanation: "Availability means the right people can use the information when they need it.",
      },
      {
        id: "cy1-q2",
        kind: "true_false",
        prompt: "A phishing message tries to trick a person into clicking, paying or sharing a secret.",
        choices: [
          { id: "true", text: "True" },
          { id: "false", text: "False" },
        ],
        correctId: "true",
        explanation: "Phishing is social engineering delivered as a message.",
      },
      {
        id: "cy1-q3",
        kind: "multiple_choice",
        prompt: "Least privilege means:",
        choices: [
          { id: "a", text: "People get only the access their work needs" },
          { id: "b", text: "Everyone is an administrator, to save time" },
          { id: "c", text: "Passwords are optional if the person is known" },
        ],
        correctId: "a",
        explanation: "Extra standing access is extra risk. Give the access the job needs.",
      },
      {
        id: "cy1-q4",
        kind: "true_false",
        prompt: "You should forward a suspicious message to colleagues so they can click the link and check it.",
        choices: [
          { id: "true", text: "True" },
          { id: "false", text: "False" },
        ],
        correctId: "false",
        explanation: "Forwarding spreads the lure. Report it on the official path and do not ask people to open it.",
      },
      {
        id: "cy1-q5",
        kind: "multiple_choice",
        prompt: "A user says they clicked a suspicious link and typed their password. What is the useful first step?",
        choices: [
          { id: "a", text: "Ask them to stop, record the facts and report it on the organisation's path" },
          { id: "b", text: "Ask them to try the password on another site to see if it still works" },
          { id: "c", text: "Build a copy of the page so the team can look at the form" },
        ],
        correctId: "a",
        explanation: "A beginner contains the situation and reports it. Testing the password elsewhere, or copying the page, is out of scope and unsafe.",
      },
    ],
  },
];

export const assignments: Assignment[] = [
  {
    id: "it-slow-computer",
    courseSlug: "it-support-helpdesk",
    title: "Slow-computer ticket",
    objective: "Investigate a slow computer and leave a ticket note plus a user update.",
    due: "2026-11-20T18:00:00+01:00",
    resource: { title: "Slow-computer brief", file: "/guides/slow-computer-ticket.txt" },
    instructions: [
      "A user in the Lagos office says, 'This laptop has been painful since yesterday. I cannot work.' They cannot say which task is slow.",
      "Write the questions you would ask. Then state one safe check on Windows and what result would support your theory.",
      "Write the ticket note (what you checked and found) and a short update in language the user can follow.",
      "Do not propose deleting their files, turning off security software or reinstalling Windows as the first step.",
    ],
  },
  {
    id: "it-connectivity",
    courseSlug: "it-support-helpdesk",
    title: "Connectivity scenarios",
    objective: "Classify three connectivity complaints and name the next check.",
    due: "2026-12-18T18:00:00+01:00",
    resource: { title: "Scenario sheet", file: "/guides/connectivity-scenarios.txt" },
    instructions: [
      "For each scenario in the guide, name the bucket: device, Wi-Fi, local network, DNS, internet or a single application.",
      "Name the first check and what result would move you to a different bucket.",
      "Say which scenario you would escalate immediately, and why.",
    ],
  },
  {
    id: "it-clarify",
    courseSlug: "it-support-helpdesk",
    title: "Clarifying questions",
    objective: "Turn one vague complaint into questions and a problem statement.",
    due: "2026-12-14T18:00:00+01:00",
    resource: { title: "Clarifying questions", file: "/guides/clarifying-questions.txt" },
    instructions: [
      "The user says, 'Nothing on this computer works anymore.'",
      "Write the questions you would ask, then a one-sentence problem statement you could put on a ticket.",
      "The due time in this sample is 14 Dec 2026, 18:00 WAT. The prototype clock is 15 Dec 2026, 12:00 WAT, so a new submission is one day late: 10% off, still accepted.",
    ],
  },
  {
    id: "it-security-scenario",
    courseSlug: "it-support-helpdesk",
    title: "Account and security scenarios",
    objective: "Respond to three support situations without weakening a control.",
    due: "2026-12-22T18:00:00+01:00",
    instructions: [
      "Someone asks you to share your own one-time code so they can 'just get in'. What do you say?",
      "A user cannot sign in to Outlook in the app, but browser mail works. What do you ask next?",
      "A message tells a colleague to disable security prompts so a document will open. What do you do?",
    ],
  },
  {
    id: "it-capstone",
    courseSlug: "it-support-helpdesk",
    title: "Capstone: Nigerian Business Services Ltd",
    objective: "Apply the full support path to a simulated workplace.",
    due: "2027-01-09T18:00:00+01:00",
    instructions: [
      "The approved capstone uses about 10 to 15 tickets. Here you work four, in writing.",
      "Ticket A: a laptop is slow after a Windows update. Ticket B: a new starter cannot sign in to mail. Ticket C: one person has no Wi-Fi and the rest of the room is fine. Ticket D: a colleague received a message asking them to confirm their password and has not clicked it.",
      "For each ticket write: the questions, the checks, the likely next step, and whether you escalate.",
      "Then write a short knowledge-base article for one fault, and a day-one onboarding checklist that does not grant administrator rights.",
      "You are marked on reasoning and communication, not on a single magic fix.",
    ],
  },
  {
    id: "cy-capstone",
    courseSlug: "cybersecurity-fundamentals",
    title: "Capstone: phishing click",
    objective: "Document a safe response to a user who clicked a phishing link and typed a password.",
    due: "2026-11-28T18:00:00+01:00",
    resource: { title: "Incident brief", file: "/guides/phishing-click-incident.txt" },
    instructions: [
      "State the risks you can see from the facts in the brief. Do not invent logs you were not given.",
      "Recommend what the user should stop doing, and what you would report.",
      "Name the parts of the response you would leave to the security contact.",
      "Do not include a copy of a malicious page, a password or instructions for tricking anyone.",
    ],
  },
  {
    id: "ss-tracker",
    courseSlug: "spreadsheets-for-support",
    title: "Equipment tracker design",
    objective: "Describe a tracker a support team could actually keep up.",
    due: "2026-12-20T18:00:00+01:00",
    instructions: [
      "List the columns you would use for loaned equipment.",
      "Say how you would stop a sort from tearing a row apart.",
      "Say which columns must never hold a password or a bank detail.",
    ],
  },
];

export const submissions: Submission[] = [
  {
    id: "sub-slow",
    assignmentId: "it-slow-computer",
    studentId: "ada",
    status: "graded",
    attempts: [
      {
        id: "att-slow-1",
        submittedAt: "2026-11-18T10:30:00+01:00",
        text: "I asked what felt slow, since when, and whether anyone else was affected. Only her laptop, since yesterday, mostly the browser and Outlook. Task Manager showed memory near full with many tabs. I closed the unused apps with her, restarted Windows, and checked that Outlook opened in a normal time. Ticket note and user update are in the file.",
        fileName: "slow-computer-notes.txt",
        daysLate: 0,
        penaltyPercent: 0,
        status: "graded",
        grade: 86,
        feedback:
          "Clear questions and a safe check. Next time, add what you would do if the disk had been full, so the reader can see the path you did not need.",
      },
    ],
  },
  {
    id: "sub-questions",
    assignmentId: "it-connectivity",
    studentId: "ada",
    status: "revision_requested",
    attempts: [
      {
        id: "att-conn-1",
        submittedAt: "2026-12-15T09:10:00+01:00",
        text: "Scenario 1 is Wi-Fi. Scenario 2 is DNS. Scenario 3 is the device. I would restart each machine.",
        daysLate: 0,
        penaltyPercent: 0,
        status: "revision_requested",
        feedback:
          "The buckets are a start, but each one needs the next check and the result that would change your mind. Restarting every machine is not a method. Please resubmit. The due time is still ahead of the prototype clock, so a resubmission today is on time.",
      },
    ],
  },
  {
    id: "sub-clarify",
    assignmentId: "it-clarify",
    studentId: "ada",
    status: "submitted",
    attempts: [
      {
        id: "att-clarify-1",
        submittedAt: "2026-12-15T09:00:00+01:00",
        text: "I asked what she was trying to do, the error she saw, and when it last worked. Problem statement: Outlook will not open on her laptop; other apps do.",
        fileName: "questions.txt",
        daysLate: 1,
        penaltyPercent: 10,
        status: "submitted",
      },
    ],
  },
  {
    id: "sub-ada-sec",
    assignmentId: "it-security-scenario",
    studentId: "ada",
    status: "under_review",
    attempts: [
      {
        id: "att-ada-sec",
        submittedAt: "2026-12-12T13:20:00+01:00",
        text: "I would refuse to share a one-time code, ask whether browser mail works, and report any request to turn security prompts off.",
        daysLate: 0,
        penaltyPercent: 0,
        status: "under_review",
      },
    ],
  },
  {
    id: "sub-health",
    assignmentId: "it-security-scenario",
    studentId: "chinedu",
    status: "under_review",
    attempts: [
      {
        id: "att-sec-chi",
        submittedAt: "2026-12-14T16:00:00+01:00",
        text: "I would refuse the one-time code, compare Outlook app and browser, and report the request to disable prompts.",
        fileName: "scenarios.txt",
        daysLate: 0,
        penaltyPercent: 0,
        status: "under_review",
      },
    ],
  },
  {
    id: "sub-eme",
    assignmentId: "it-connectivity",
    studentId: "emeka",
    status: "submitted",
    attempts: [
      {
        id: "att-eme-1",
        submittedAt: "2026-12-15T08:05:00+01:00",
        text: "Wrote a bucket and a first check for each scenario. File attached.",
        fileName: "connectivity-emeka.txt",
        daysLate: 0,
        penaltyPercent: 0,
        status: "submitted",
      },
    ],
  },
  {
    id: "sub-cy",
    assignmentId: "cy-capstone",
    studentId: "ada",
    status: "graded",
    attempts: [
      {
        id: "att-cy-1",
        submittedAt: "2026-11-27T15:00:00+01:00",
        text: "I told the user to stop clicking and not to type the password anywhere else. I recorded the time, that they had typed the work password, and that they had not paid. I reported it to the security contact and left the reset and the wider search to them. I did not delete the message.",
        fileName: "incident-note.txt",
        daysLate: 0,
        penaltyPercent: 0,
        status: "graded",
        grade: 78,
        feedback:
          "The user message is calm and the boundary is right. Add the exact words you would use when you report it, so a senior does not have to interview you for the timeline.",
      },
    ],
  },
  {
    id: "sub-fatima-ss",
    assignmentId: "ss-tracker",
    studentId: "fatima",
    status: "submitted",
    attempts: [
      {
        id: "att-ss-1",
        submittedAt: "2026-12-13T11:00:00+01:00",
        text: "Columns: item, serial, holder, date out, date back. I would convert the range to a table before sorting. No password column.",
        daysLate: 0,
        penaltyPercent: 0,
        status: "submitted",
      },
    ],
  },
];

export const posts: Post[] = [
  {
    id: "post-1",
    courseSlug: "it-support-helpdesk",
    authorId: "ada",
    title: "How many questions is too many?",
    body: "A user said the laptop was slow and then went quiet when I asked a third question. How do you keep the questions short without guessing?",
    createdAt: "2026-12-10T09:00:00+01:00",
    replies: [
      {
        id: "reply-1",
        authorId: "elisha",
        body: "Tell them why you are asking. 'I want to avoid changing the wrong thing.' Then ask what is slow, since when, and whether anyone else is affected. Three good questions beat a long list. Write their words in the ticket.",
        createdAt: "2026-12-10T11:20:00+01:00",
      },
    ],
  },
  {
    id: "post-2",
    courseSlug: "it-support-helpdesk",
    authorId: "chinedu",
    title: "169.254 on one laptop",
    body: "ipconfig shows 169.254 and the rest of the office is fine. I have not changed any settings. Is the next step the device, or do I escalate the router?",
    createdAt: "2026-12-12T14:10:00+01:00",
    replies: [
      {
        id: "reply-2",
        authorId: "emeka",
        body: "I had one like this in the exercise. I noted the address and checked whether the cable was seated before I touched the router, because everyone else was working.",
        createdAt: "2026-12-12T15:02:00+01:00",
      },
    ],
  },
  {
    id: "post-3",
    courseSlug: "cybersecurity-fundamentals",
    authorId: "blessing",
    title: "User wants me to confirm a link",
    body: "A colleague forwarded a mail and asked me to click it to see if it is safe. The week 1 lesson says not to. What should I offer instead?",
    createdAt: "2026-12-08T08:40:00+01:00",
    replies: [
      {
        id: "reply-3",
        authorId: "elisha",
        body: "Thank them for asking before they clicked. Look at the description they can already see: sender, tone, and what it asks for. Do not open the link to 'check'. Show them how to report it. If the message claims to be internal, they can confirm with the person by a known phone number, not by replying.",
        createdAt: "2026-12-08T10:05:00+01:00",
      },
    ],
  },
];

export const enrolments: Enrolment[] = [
  {
    id: "enr-ada-it",
    studentId: "ada",
    courseSlug: "it-support-helpdesk",
    access: "free",
    status: "active",
    startedOn: "2026-11-02T09:00:00+01:00",
    cohortId: "its-dec-2026",
  },
  {
    id: "enr-ada-cy",
    studentId: "ada",
    courseSlug: "cybersecurity-fundamentals",
    access: "free",
    status: "completed",
    startedOn: "2026-10-06T09:00:00+01:00",
  },
  {
    id: "enr-chi-it",
    studentId: "chinedu",
    courseSlug: "it-support-helpdesk",
    access: "cohort",
    status: "active",
    startedOn: "2026-12-01T09:00:00+01:00",
    cohortId: "its-dec-2026",
  },
  {
    id: "enr-eme-it",
    studentId: "emeka",
    courseSlug: "it-support-helpdesk",
    access: "free",
    status: "active",
    startedOn: "2026-12-04T09:00:00+01:00",
  },
  {
    id: "enr-ble-cy",
    studentId: "blessing",
    courseSlug: "cybersecurity-fundamentals",
    access: "free",
    status: "active",
    startedOn: "2026-12-01T09:00:00+01:00",
  },
  {
    id: "enr-fat-ss",
    studentId: "fatima",
    courseSlug: "spreadsheets-for-support",
    access: "purchase",
    status: "active",
    startedOn: "2026-12-11T09:00:00+01:00",
  },
  {
    id: "enr-sam-old",
    studentId: "samuel",
    courseSlug: "intro-to-computers-2024",
    access: "free",
    status: "completed",
    startedOn: "2024-06-01T09:00:00+01:00",
  },
];

export const cohorts: Cohort[] = [
  {
    id: "its-dec-2026",
    courseSlug: "it-support-helpdesk",
    name: "December 2026",
    start: "2026-12-01",
    end: "2026-12-26",
    instructorId: "elisha",
    seats: 50,
    sessions: [
      {
        id: "ses-1",
        week: 1,
        date: "2026-12-03T18:00:00+01:00",
        start: "18:00",
        end: "20:00",
        title: "Foundations and a Windows demonstration",
        agenda: [
          "20 min: review and questions",
          "30 min: instructor demonstration",
          "40 min: guided practical",
          "20 min: workplace scenario",
          "10 min: review and the assignment",
        ],
      },
      {
        id: "ses-2",
        week: 2,
        date: "2026-12-10T18:00:00+01:00",
        start: "18:00",
        end: "20:00",
        title: "Connectivity workshop",
        agenda: ["Review week 1 tickets", "Demonstrate ipconfig, ping and nslookup", "Guided scenarios", "Assignment briefing"],
      },
      {
        id: "ses-3",
        week: 3,
        date: "2026-12-17T18:00:00+01:00",
        start: "18:00",
        end: "20:00",
        title: "Microsoft 365 and security habits",
        agenda: ["Questions", "Demonstration of a safe password reset conversation", "Scenario practice", "What not to disable"],
      },
      {
        id: "ses-4",
        week: 4,
        date: "2026-12-24T18:00:00+01:00",
        start: "18:00",
        end: "20:00",
        title: "Tickets and capstone clinic",
        agenda: ["Review notes", "Work one capstone ticket together", "Clinic for individual questions"],
      },
    ],
    announcements: [
      {
        id: "ann-1",
        title: "Week 3 live session",
        date: "2026-12-14T09:00:00+01:00",
        body: "Thursday 17 Dec, 18:00–20:00 WAT. Bring one real or sample account question. Do not bring a user's password. The room link will be posted by the instructor. This prototype has no live room.",
      },
    ],
  },
  {
    id: "its-jan-2027",
    courseSlug: "it-support-helpdesk",
    name: "January 2027",
    start: "2027-01-12",
    end: "2027-02-06",
    instructorId: "elisha",
    seats: 50,
    sessions: [
      {
        id: "ses-j1",
        week: 1,
        date: "2027-01-14T18:00:00+01:00",
        start: "18:00",
        end: "20:00",
        title: "Cohort start",
        agenda: ["Introductions", "How the live hour is structured", "Week 1 practical"],
      },
    ],
    announcements: [],
  },
];

export const attendance: Attendance[] = [
  { id: "att-a1", cohortId: "its-dec-2026", sessionId: "ses-1", studentId: "ada", mark: "present" },
  { id: "att-a2", cohortId: "its-dec-2026", sessionId: "ses-2", studentId: "ada", mark: "late" },
  { id: "att-a3", cohortId: "its-dec-2026", sessionId: "ses-3", studentId: "ada", mark: "not_yet" },
  { id: "att-a4", cohortId: "its-dec-2026", sessionId: "ses-4", studentId: "ada", mark: "not_yet" },
  { id: "att-c1", cohortId: "its-dec-2026", sessionId: "ses-1", studentId: "chinedu", mark: "present" },
  { id: "att-c2", cohortId: "its-dec-2026", sessionId: "ses-2", studentId: "chinedu", mark: "absent" },
  { id: "att-c3", cohortId: "its-dec-2026", sessionId: "ses-3", studentId: "chinedu", mark: "not_yet" },
  { id: "att-c4", cohortId: "its-dec-2026", sessionId: "ses-4", studentId: "chinedu", mark: "not_yet" },
];

export const certificates: Certificate[] = [
  {
    id: "SK-2026-00418",
    studentId: "ada",
    courseSlug: "cybersecurity-fundamentals",
    issuedOn: "2026-12-02T10:00:00+01:00",
  },
];

export const portfolio: PortfolioItem[] = [
  {
    id: "port-1",
    studentId: "ada",
    slug: "ada-okafor",
    courseSlug: "cybersecurity-fundamentals",
    title: "Phishing detection exercise",
    summary:
      "Labelled five message descriptions, named the clues, and wrote what to tell the user. No links were opened.",
    grade: 82,
    feedback: "The clues are specific. The advice to the user is safe and short enough to reuse.",
  },
  {
    id: "port-2",
    studentId: "ada",
    slug: "ada-okafor",
    courseSlug: "cybersecurity-fundamentals",
    title: "Incident note: user clicked a phishing link",
    summary:
      "Recorded the timeline, told the user what to stop doing, and left the password reset to the security contact.",
    grade: 78,
    feedback: "The boundary is right. The report would be stronger with the exact words used when escalating.",
  },
  {
    id: "port-3",
    studentId: "ada",
    slug: "ada-okafor",
    courseSlug: "it-support-helpdesk",
    title: "Slow-computer ticket",
    summary:
      "Turned a vague complaint into a memory-pressure check, restarted Windows and verified the user's task.",
    grade: 86,
    feedback: "Safe and documented. Mention the disk-full path you ruled out.",
  },
];

export const transactions: Transaction[] = [
  {
    id: "txn-ada-it",
    studentId: "ada",
    description: "IT Support and Helpdesk for Beginners",
    amountNaira: 0,
    status: "free",
    reference: "FREE-SAMPLE-1001",
    date: "2026-11-02T09:00:00+01:00",
    kind: "free_enrolment",
    courseSlug: "it-support-helpdesk",
  },
  {
    id: "txn-ada-cy",
    studentId: "ada",
    description: "Cybersecurity Fundamentals for Beginners",
    amountNaira: 0,
    status: "free",
    reference: "FREE-SAMPLE-1002",
    date: "2026-10-06T09:00:00+01:00",
    kind: "free_enrolment",
    courseSlug: "cybersecurity-fundamentals",
  },
  {
    id: "txn-ada-fail",
    studentId: "ada",
    description: "Spreadsheets for Support Teams",
    amountNaira: 1500,
    status: "failed",
    reference: "PSK-SAMPLE-2044",
    date: "2026-12-09T19:12:00+01:00",
    kind: "course",
    courseSlug: "spreadsheets-for-support",
  },
  {
    id: "txn-fatima-ss",
    studentId: "fatima",
    description: "Spreadsheets for Support Teams",
    amountNaira: 1500,
    status: "paid",
    reference: "PSK-SAMPLE-1881",
    date: "2026-12-11T09:04:00+01:00",
    kind: "course",
    courseSlug: "spreadsheets-for-support",
    refundHint: "eligible",
  },
  {
    id: "txn-blessing-old",
    studentId: "blessing",
    description: "Example paid course, 40% complete",
    amountNaira: 1500,
    status: "paid",
    reference: "PSK-SAMPLE-1420",
    date: "2026-11-01T09:00:00+01:00",
    kind: "course",
    courseSlug: "spreadsheets-for-support",
    refundHint: "ineligible",
  },
  {
    id: "txn-fatima-sub",
    studentId: "fatima",
    description: "SkillKonnect monthly subscription",
    amountNaira: 2000,
    status: "paid",
    reference: "PSK-SAMPLE-1902",
    date: "2026-12-01T08:00:00+01:00",
    kind: "subscription",
    refundHint: "billing_error",
  },
];

export const subscriptions = [
  {
    id: "sub-fatima",
    studentId: "fatima",
    planId: "monthly" as const,
    status: "active" as const,
    startedOn: "2026-12-01T08:00:00+01:00",
    renewsOn: "2027-01-01T08:00:00+01:00",
  },
];

export const users: AppUser[] = [
  { id: "ada", name: "Ada Okafor", email: "ada.okafor@example.com", role: "student", status: "active", location: "Lagos" },
  { id: "chinedu", name: "Chinedu Bello", email: "chinedu.bello@example.com", role: "student", status: "active", location: "Abuja" },
  { id: "fatima", name: "Fatima Yusuf", email: "fatima.yusuf@example.com", role: "student", status: "active", location: "Kano" },
  { id: "emeka", name: "Emeka Nwosu", email: "emeka.nwosu@example.com", role: "student", status: "active", location: "Enugu" },
  { id: "blessing", name: "Blessing Ekanem", email: "blessing.ekanem@example.com", role: "student", status: "active", location: "Port Harcourt" },
  { id: "samuel", name: "Samuel Ade", email: "samuel.ade@example.com", role: "student", status: "suspended", location: "Lagos" },
  { id: "elisha", name: "Elisha Irabor", email: "elisha.irabor@example.com", role: "instructor", status: "active", location: "Nigeria" },
  { id: "tunde", name: "Tunde Adeyemi", email: "tunde.adeyemi@example.com", role: "instructor", status: "active", location: "Ibadan" },
  { id: "ngozi", name: "Ngozi Okeke", email: "ngozi.okeke@example.com", role: "course_manager", status: "active", location: "Lagos" },
  { id: "ibrahim", name: "Ibrahim Lawal", email: "ibrahim.lawal@example.com", role: "admin", status: "active", location: "Abuja" },
  { id: "yetunde", name: "Yetunde Balogun", email: "yetunde.balogun@example.com", role: "support_officer", status: "active", location: "Lagos" },
];

export const applications: InstructorApplication[] = [
  {
    id: "app-tunde",
    name: "Tunde Adeyemi",
    email: "tunde.adeyemi@example.com",
    location: "Ibadan",
    areas: "Spreadsheets and operations tracking for support teams.",
    outline: "One week. Tables, checks before sharing, a short design assignment.",
    status: "approved",
    note: "Sample decision: approved to teach. Courses still need their own approval before publication.",
  },
  {
    id: "app-amaka",
    name: "Amaka Eze",
    email: "amaka.eze@example.com",
    location: "Lagos",
    areas: "Introducing cloud services to complete beginners.",
    outline: "Two weeks. What a cloud service is, shared files, and what a junior should not configure.",
    status: "under_review",
    note: "Waiting for a course manager to confirm teaching experience and the sample outline.",
  },
  {
    id: "app-kunle",
    name: "Kunle Danjuma",
    email: "kunle.danjuma@example.com",
    location: "Abuja",
    areas: "General computing.",
    outline: "Submitted without a sample lesson.",
    status: "returned",
    note: "Returned: add a sample lesson and say which skills learners will practise.",
  },
];

export const supportRequests: SupportRequest[] = [
  {
    id: "sup-1",
    studentId: "ada",
    topic: "Payment",
    body: "My example checkout for the spreadsheets course failed. I was not enrolled. Is that expected when a payment fails?",
    status: "open",
    openedOn: "2026-12-09T19:20:00+01:00",
  },
  {
    id: "sup-2",
    studentId: "emeka",
    topic: "Lessons",
    body: "The video area says no file is loaded. Can I still finish the lesson from the text and the lab guide?",
    status: "waiting",
    openedOn: "2026-12-11T08:15:00+01:00",
  },
  {
    id: "sup-3",
    studentId: "chinedu",
    topic: "Cohort",
    body: "I can see the 17 Dec session but not a room link. Where will it appear?",
    status: "resolved",
    openedOn: "2026-12-13T17:40:00+01:00",
  },
];

export const auditLog: AuditEntry[] = [
  { id: "aud-1", at: "2026-12-02T10:00:00+01:00", actor: "System", action: "Issued certificate", target: "SK-2026-00418 · Ada Okafor" },
  { id: "aud-2", at: "2026-12-01T09:00:00+01:00", actor: "Ngozi Okeke", action: "Opened cohort", target: "IT Support · December 2026" },
  { id: "aud-3", at: "2026-11-20T12:00:00+01:00", actor: "Elisha Irabor", action: "Graded assignment", target: "Slow-computer ticket · Ada Okafor · 86" },
  { id: "aud-4", at: "2026-11-15T09:30:00+01:00", actor: "Ngozi Okeke", action: "Published course", target: "Cybersecurity Fundamentals for Beginners" },
  { id: "aud-5", at: "2026-11-12T14:00:00+01:00", actor: "Ibrahim Lawal", action: "Approved instructor", target: "Tunde Adeyemi" },
  { id: "aud-6", at: "2026-10-02T11:00:00+01:00", actor: "Ibrahim Lawal", action: "Archived course", target: "Intro to Computers (2024)" },
  { id: "aud-7", at: "2026-09-18T16:10:00+01:00", actor: "Yetunde Balogun", action: "Resolved support request", target: "sup-3 room link question" },
];

export const faqs: FaqItem[] = [
  {
    id: "free",
    question: "Which courses are free?",
    answer: [
      "Courses with a Free badge can be joined without payment. The two approved beginner courses are free in this prototype.",
      "A free enrolment is still an enrolment. Progress, assignments and certificates follow the same rules as a paid course.",
    ],
  },
  {
    id: "purchase",
    question: "What do I get if I buy a course?",
    answer: [
      "An individual purchase gives lifetime access to that course. Access remains if a subscription ends.",
      "Outside instructors are paid by Paystack split payments: 70% to the instructor and 30% to SkillKonnect. You pay the price shown. The split is not an extra fee.",
      PRICE_NOTE,
    ],
  },
  {
    id: "subscription",
    question: "What does a subscription include?",
    answer: [
      "Monthly and annual subscriptions cover Leenkonnect's own eligible courses only. They do not include courses from outside instructors.",
      "Free eligible courses can be joined without a subscription. A subscription matters when Leenkonnect publishes a paid eligible course.",
      "Cancel any time to stop the next renewal. A period that has already started is not refunded, except for a billing error.",
      PRICE_NOTE,
    ],
  },
  {
    id: "refund-self",
    question: "What is the refund rule for a self-paced course?",
    answer: [refunds.selfPaced, "Progress and certificates are checked before a refund is approved."],
  },
  {
    id: "refund-cohort",
    question: "What is the refund rule for a cohort?",
    answer: [
      refunds.cohort,
      "A student can be in one active cohort per course. A free transfer moves that seat. It does not add a second seat.",
    ],
  },
  {
    id: "pass",
    question: "What is the pass mark?",
    answer: [
      "The pass mark for quizzes is 70%. A result below 70% is a fail. You can retake a quiz in this prototype.",
      "Assignments are marked by the instructor. They can be resubmitted. Late submissions lose 10% per day and are not accepted after 3 days. That late rule is a placeholder.",
    ],
  },
  {
    id: "certificate",
    question: "When is a certificate issued?",
    answer: [
      "After the course completion rules are met: required lessons, the pass mark on required quizzes, and a grade on required assignments including the capstone.",
      "Each certificate has an ID and a public verification page. From your account you can add it to LinkedIn or print it. Graded practical work can also appear on a portfolio page.",
    ],
  },
  {
    id: "cohort-phase",
    question: "Are there live classes now?",
    answer: [
      "Self-paced courses are the first release. Cohort screens — timetable, live session, attendance and announcements — are included and marked as cohort mode, phase 2.",
      "The live room link is a placeholder. No class is actually scheduled by this prototype.",
    ],
  },
  {
    id: "video",
    question: "How do lesson videos work on a small data plan?",
    answer: [
      videoNote,
      "Most lessons can be completed from the writing and the lab guide without playing anything.",
    ],
  },
  {
    id: "community",
    question: "Where is the community?",
    answer: [
      "The general community is a WhatsApp group, not a section of this app. Each course still has its own discussion for people on that course.",
      brand.whatsappNote,
    ],
  },
  {
    id: "instructors",
    question: "Can I teach on SkillKonnect?",
    answer: [
      "Outside instructors apply, are verified and need approval before they can teach. Every course also needs approval before it is published. Statuses are Draft, Under review, Published and Archived.",
      "On an individual course purchase, the instructor receives 70% and SkillKonnect 30%, through Paystack split payments.",
    ],
  },
];

export const metrics: MetricGroup[] = [
  {
    id: "acquisition",
    title: "Acquisition",
    items: [
      { label: "New student registrations", value: "36", note: "Sample, this month" },
      { label: "Catalogue visits", value: "420", note: "Sample, this month" },
      { label: "Registration conversion", value: "9%", note: "Sample. Visits that became registrations." },
    ],
  },
  {
    id: "engagement",
    title: "Engagement",
    items: [
      { label: "Registered students", value: "128", note: "Sample total" },
      { label: "Active students", value: "58", note: "Sample, last 7 days" },
      { label: "Lessons marked complete", value: "640", note: "Sample, this month" },
      { label: "Course discussion posts", value: "22", note: "Sample, this month. WhatsApp is not counted here." },
    ],
  },
  {
    id: "learning",
    title: "Learning outcomes",
    items: [
      { label: "Quiz pass rate", value: "71%", note: "Sample. Pass mark is 70%." },
      { label: "Assignment completion", value: "64%", note: "Sample" },
      { label: "Capstone completion", value: "18%", note: "Sample" },
      { label: "Course completion", value: "11%", note: "Sample" },
    ],
  },
  {
    id: "business",
    title: "Business performance",
    items: [
      { label: "Paid enrolments", value: "7", note: "Sample, this month" },
      { label: "Active subscriptions", value: "4", note: "Sample" },
      { label: "Subscription conversions", value: "3%", note: "Sample of new students" },
      { label: "Revenue", value: "₦24,500", note: "Sample, this month. Not a forecast." },
      { label: "Revenue per paying student", value: "₦3,500", note: "Sample average" },
      { label: "Purchase conversion", value: "4%", note: "Sample of catalogue visits" },
    ],
  },
  {
    id: "operations",
    title: "Operational performance",
    items: [
      { label: "Approved instructors", value: "2", note: "Sample" },
      { label: "Published courses", value: "3", note: "Sample, including one example paid course" },
      { label: "Assignment review time", value: "2 days", note: "Sample median" },
      { label: "Open support requests", value: "3", note: "Matches the sample queue" },
      { label: "Support resolution time", value: "1 day", note: "Sample median" },
      { label: "Payment failure rate", value: "3%", note: "Sample" },
      { label: "Platform availability", value: "Not measured", note: "This prototype does not report uptime." },
    ],
  },
];

export const studentNames: Record<string, string> = Object.fromEntries(users.map((user) => [user.id, user.name]));

export function getCourse(slug: string): Course | undefined {
  return courses.find((course) => course.slug === slug);
}

export function getPerson(id: string): Person | AppUser | undefined {
  return people.find((person) => person.id === id) ?? users.find((user) => user.id === id);
}

export function getQuiz(id: string): Quiz | undefined {
  return quizzes.find((quiz) => quiz.id === id);
}

export function getAssignment(id: string): Assignment | undefined {
  return assignments.find((item) => item.id === id);
}

export function findLesson(slug: string, lessonId: string) {
  for (const mod of curricula[slug] ?? []) {
    const lesson = mod.lessons.find((item) => item.id === lessonId);
    if (lesson) return { module: mod, lesson };
  }
  return undefined;
}

export const initialCompleted = ["it-role", "it-hardware", "it-windows", "it-method", "it-lab-health", ...lessonIds("cybersecurity-fundamentals")];

export const portfolioSlug = "ada-okafor";
