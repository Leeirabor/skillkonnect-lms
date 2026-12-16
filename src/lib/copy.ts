export const PASS_MARK = 70;

export const TERMS_VERSION = "0.3";

export const SPLIT = { instructorPercent: 70, platformPercent: 30 } as const;

export const WHATSAPP_URL = "https://chat.whatsapp.com/GNdxr8alSaQLvp3H14ovNp?s=cl&p=a&iam=2";

export const PRICE_NOTE = "Prices are in naira before VAT. VAT is added at checkout when an administrator has it switched on.";

export const refunds = {
  selfPaced:
    "Self-paced courses: a full refund of the amount paid, including VAT, within 7 days if you are under 20% complete and no certificate has been issued.",
  cohort:
    "Cohorts: a full refund up to 7 days before the start, 50% until the end of week 1, and one free transfer to a later cohort. Cohort courses are not open yet.",
  subscription:
    "Subscriptions: cancel any time to stop the next renewal. A period that has already started is not refunded, except for a billing error.",
};

export const lateRule =
  "Late assignments lose 10% of the mark per day. Nothing is accepted after 3 days. If a course has no due date, work is on time.";

export const videoNote =
  "Lessons are mainly text and downloadable lab guides. When a lesson has a video, playback starts at 480p, and 720p is available. Your email is shown as a faint watermark while it plays.";

export const categories = [
  "IT support",
  "Cybersecurity",
  "Data",
  "Networking",
  "Cloud",
  "Software development",
  "UI/UX design",
] as const;

export const brand = {
  name: "SkillKonnect",
  tagline: "Learn. Build. Grow.",
  subline: "Your pathway into technology.",
  companyLine: "A Leenkonnect company",
  owner: "Leenkonnect Solutions",
  site: "skillkonnect.com",
  market: "Nigeria",
  whatsappLabel: "Join our WhatsApp community",
  whatsappUrl: WHATSAPP_URL,
  whatsappNote: "The general community stays on WhatsApp. Course discussions stay inside each course.",
};

export const faqs = [
  {
    id: "free",
    question: "Which courses are free?",
    answer: [
      "Courses with a Free badge can be joined without payment. IT Support and Helpdesk for Beginners and Cybersecurity Fundamentals for Beginners are free.",
      "A free enrolment is still an enrolment. Progress, assignments and certificates follow the same rules as a paid course.",
    ],
  },
  {
    id: "purchase",
    question: "What do I get if I buy a course?",
    answer: [
      "An individual purchase gives lifetime access to that course. Access remains if a subscription ends.",
      "For an individual course purchase, 70% of the course price is allocated to the instructor and 30% to SkillKonnect. After the learner completes the course and receives a certificate, the instructor's share becomes eligible for admin-approved payout after 7 days. Flutterwave transfer fees are deducted from the instructor's share.",
      "Paid self-paced courses are usually between ₦5,000 and ₦15,000. An administrator sets the price.",
    ],
  },
  {
    id: "subscription",
    question: "What does a subscription include?",
    answer: [
      "The monthly plan is ₦2,000 before VAT. The annual plan is ₦20,000 before VAT, which is two months free compared with paying monthly. When VAT is on at 7.5%, the totals are ₦2,150 a month and ₦21,500 a year.",
      "A subscription covers Leenkonnect’s own eligible courses only. It does not include courses from outside instructors.",
      "Free eligible courses can be joined without a subscription.",
      "Cancel any time to stop the next renewal. A period that has already started is not refunded, except for a billing error.",
    ],
  },
  {
    id: "refund-self",
    question: "What is the refund rule for a self-paced course?",
    answer: [refunds.selfPaced, "Progress and certificates are checked before a refund is recorded."],
  },
  {
    id: "refund-cohort",
    question: "What is the refund rule for a cohort?",
    answer: [refunds.cohort, "A student can be in one active cohort per course."],
  },
  {
    id: "pass",
    question: "What is the pass mark?",
    answer: [
      "The pass mark for quizzes is 70%. A result below 70% is a fail. You can retake a quiz.",
      "Assignments can be resubmitted. Late submissions lose 10% per day and are not accepted after 3 days.",
    ],
  },
  {
    id: "certificate",
    question: "When is a certificate issued?",
    answer: [
      "After you complete the lessons, pass each required quiz at 70% or more, and receive a passing grade on each required assignment.",
      "Each certificate has an ID and a public verification page. You can add it to LinkedIn or print it.",
    ],
  },
  {
    id: "cohort-phase",
    question: "Are there live classes now?",
    answer: ["Cohort courses are not open yet. The courses you can join today are self-paced."],
  },
  {
    id: "video",
    question: "How do lesson videos work on a small data plan?",
    answer: [videoNote, "Most lessons can be completed from the writing and the lab guide without playing anything."],
  },
  {
    id: "community",
    question: "Where is the community?",
    answer: [
      "The general community is a WhatsApp group, not a section of this app. Each course has its own discussion for people on that course.",
      brand.whatsappNote,
    ],
  },
  {
    id: "instructors",
    question: "Can I teach on SkillKonnect?",
    answer: [
      "Apply from your account. An administrator approves the application before you can teach. Every course also needs approval before it is published.",
      "On an individual course purchase, the instructor receives 70% and SkillKonnect 30%.",
    ],
  },
];
