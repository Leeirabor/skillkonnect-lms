import type { Lesson, Module } from "./types";

/**
 * Lesson text for the prototype. Imported only through mock-data.ts.
 * IT Support and Cybersecurity follow the approved curricula. Other courses
 * are short examples so draft, review, archive and paid checkout can be clicked.
 */

function reading(
  id: string,
  title: string,
  objective: string,
  paragraphs: string[],
  minutes = 12,
  check?: Lesson["check"],
): Lesson {
  return { id, title, minutes, kind: "reading", objective, paragraphs, check };
}

function video(
  id: string,
  title: string,
  objective: string,
  paragraphs: string[],
  videoMinutes: number,
  minutes = 18,
  check?: Lesson["check"],
): Lesson {
  return {
    id,
    title,
    minutes,
    kind: "video",
    objective,
    paragraphs,
    videoMinutes,
    check,
  };
}

function lab(
  id: string,
  title: string,
  objective: string,
  paragraphs: string[],
  guide: { title: string; file: string; steps: string[] },
  minutes = 25,
): Lesson {
  return { id, title, minutes, kind: "lab", objective, paragraphs, lab: guide };
}

function activity(
  id: string,
  title: string,
  kind: "quiz" | "assignment",
  objective: string,
  paragraphs: string[],
  link: { quizId?: string; assignmentId?: string },
): Lesson {
  return { id, title, minutes: kind === "quiz" ? 20 : 40, kind, objective, paragraphs, ...link };
}

const itSupport: Module[] = [
  {
    id: "it-w1",
    title: "IT support foundations and Windows",
    week: 1,
    outcome: "Explain the support role and troubleshoot a Windows workstation in a safe order.",
    lessons: [
      video(
        "it-role",
        "What is IT support?",
        "Explain what IT support does at work, and how helpdesk, support and the lines of support fit together.",
        [
          "IT support is the work of helping people use the organisation's technology, and of putting things right when they break. In a junior role you are often the first person a colleague speaks to.",
          "Three names overlap, and they are not the same job. A helpdesk usually takes the call or the ticket and handles common requests. IT support often goes further and troubleshoots the device. System administration looks after servers and the wider setup. This course stops at entry-level support. It is not a system administration programme.",
          "Work is split into lines. First-line takes the issue, gathers the facts and fixes what it safely can. Second-line handles harder faults. Third-line is a specialist or a vendor. You escalate when you lack the access, the skill or the authority, and you pass on notes the next person can use.",
          "An incident is something broken or degraded, such as a laptop that will not start. A service request is a standard ask, such as an account for a new starter. A problem is the underlying cause of repeat incidents. Users are the people you support. Customer service sits beside the technical step: people remember whether you listened.",
          "IT support is a business function. The aim is to keep colleagues working, protect information and leave a record the next person can trust.",
        ],
        16,
        20,
        {
          prompt: "A colleague asks for a new email account, and nothing is broken. Is that an incident or a service request?",
          answer: "A service request. An incident is an unplanned break or degradation. A standard ask, such as access for a new starter, is a service request.",
        },
      ),
      reading(
        "it-hardware",
        "Computer hardware fundamentals",
        "Name the main parts of a computer and separate a hardware fault from a software fault.",
        [
          "The CPU does the processing. RAM holds the work that is happening now. Storage keeps files when the power is off. A hard disk drive (HDD) stores data on spinning platters. A solid-state drive (SSD) has no moving parts and is usually faster to read.",
          "The motherboard connects the parts. The power supply feeds them. You will also meet monitors, keyboards, mice, network adapters, USB and other common ports, printers and further peripherals. A laptop holds the same ideas in a tighter case.",
          "A hardware fault is a physical part that has failed, is loose or is unplugged. A software fault is Windows or an application misbehaving on hardware that is otherwise sound. Ask when it started and what changed. That is how you begin to tell them apart.",
          "On this course you identify parts from the outside and from Windows. You do not open a sealed laptop, and you do not replace parts. If a check needs that, you document what you see and escalate.",
        ],
        14,
      ),
      reading(
        "it-windows",
        "Windows fundamentals",
        "Find your way around Windows 10 and 11 well enough to support a user.",
        [
          "The course environment is Windows 10 and 11. The desktop, Start menu and Settings are where most user tasks begin. File Explorer is where files and folders live. Applications are the programs people actually work in.",
          "Task Manager shows what is using the processor, memory and disk. Device Manager lists hardware the system can see. Windows Update delivers fixes. Storage settings show when a disk is full. User accounts keep one person's sign-in separate from another's. System Information is a calm place to read the edition, version and device name before you escalate.",
          "Restart closes Windows and starts it again, which clears many stuck states. Shut down turns the machine off. They are not the same, so do not use the words as if they were.",
          "Basic Windows security, for a junior, means noticing whether updates are waiting, whether the person is signed in with a standard account rather than an administrator, and whether you are about to change something you cannot undo. Privileged changes are for an instructor to demonstrate. You can learn the path without making them.",
        ],
        16,
        {
          prompt: "A user says they 'turned it off and on'. What do you need to clarify?",
          answer: "Whether they restarted Windows or shut it down. Restart is the check that reloads the system. Shut down only turns it off.",
        },
      ),
      video(
        "it-method",
        "Troubleshooting methodology",
        "Follow a safe sequence instead of guessing at the cause.",
        [
          "Use this order. Identify the problem in the user's words. Gather information: what they expected, what happened, when it started and how many people are affected. Establish a theory. Test it in a way you can undo. Implement a solution. Verify that the user's actual task now works. Document what you did. Escalate when you should stop.",
          "A complaint such as 'it is slow' is not yet a problem statement. Ask what is slow, since when, and whether anyone else is affected. Write the answers down.",
          "Safe testing means you are not deleting another person's files, turning off security software or changing a setting you cannot reverse. If a step needs an administrator, stop and escalate with your notes.",
          "The point of the sequence is judgement. You are learning to think a fault through, not to memorise a script for one error message.",
        ],
        14,
        18,
      ),
      lab(
        "it-lab-health",
        "Lab: Windows workstation health check",
        "Carry out a health check and write down what you found.",
        [
          "This is guided practice. You look, you record, and you do not 'fix' things that are outside a junior's authority. If you are not on a Windows computer, complete the guide as a written plan and say which screen you would open.",
          "A health check is something a workplace might ask of a junior before a user arrives, or when a ticket says the computer feels wrong but names no error.",
        ],
        {
          title: "Windows workstation health check",
          file: "/guides/windows-workstation-health-check.txt",
          steps: [
            "Read the device name, Windows edition and version from System Information.",
            "Open Task Manager and note anything using an unusual share of memory or disk.",
            "Check Storage and write down free space.",
            "Look at Windows Update for a pending restart.",
            "Confirm whether the signed-in account is a standard user or an administrator.",
            "Write five lines: what you checked, what you found, and what you would escalate.",
          ],
        },
      ),
      lab(
        "it-lab-hardware",
        "Lab: hardware identification",
        "Identify the hardware in front of you without opening the case.",
        [
          "Use the labels on the device, the ports you can see and Device Manager. Guessing a model from memory is not the task. Recording what you can actually see is the task.",
        ],
        {
          title: "Hardware identification",
          file: "/guides/hardware-identification.txt",
          steps: [
            "List the device type: laptop or desktop.",
            "Name each port you can see, in plain language.",
            "From Device Manager or the label, note the manufacturer if it is shown.",
            "State one clue that would point you to a hardware fault, and one clue that would point you to software.",
          ],
        },
        20,
      ),
      lab(
        "it-lab-questions",
        "Lab: clarifying questions",
        "Turn a vague complaint into questions that narrow the fault.",
        [
          "Users often report the impact, not the cause. 'The computer is useless' might mean mail will not send, or the fan is loud, or a file will not open. Your questions make the ticket something a technician can act on.",
        ],
        {
          title: "Clarifying questions",
          file: "/guides/clarifying-questions.txt",
          steps: [
            "Read the complaint exactly as the user said it.",
            "Write the questions you would ask before you propose a cause.",
            "Mark which answers would change your next step.",
            "Stop when you have a problem statement. Do not invent a fix you have not tested.",
          ],
        },
        20,
      ),
      activity(
        "it-task-slow",
        "Assignment: slow-computer ticket",
        "assignment",
        "Investigate a slow computer, record your reasoning and write a user update.",
        [
          "This is the week 1 workplace simulation. The full brief is on the assignment page, with the late-submission rule and your earlier attempts.",
        ],
        { assignmentId: "it-slow-computer" },
      ),
      activity(
        "it-quiz-1",
        "Week 1 quiz",
        "quiz",
        "Check whether you can apply the week 1 ideas, not only recall the names.",
        [
          "The approved course plan uses a quiz of about 15 to 20 questions. This prototype includes a shorter mixed quiz so you can see scoring. The pass mark is 70%.",
        ],
        { quizId: "it-week-1" },
      ),
    ],
  },
  {
    id: "it-w2",
    title: "Networking and connectivity support",
    week: 2,
    outcome: "Describe a connection well enough to troubleshoot common user connectivity problems.",
    lessons: [
      reading(
        "it-networks",
        "Networking fundamentals",
        "Use networking words precisely enough to tell where a user's connection is failing.",
        [
          "A network is a set of devices that can exchange data. A LAN is the local network, such as an office or a home. A WAN covers a wider distance. The internet is not a synonym for 'the network'. A person can be on the office LAN and still have no path to the internet.",
          "A router joins networks. A switch connects wired devices on a LAN. An access point offers Wi-Fi. Ethernet is a wired connection. An IP address is the device's address on the network. A MAC address identifies the network adapter. DHCP gives out IP addresses automatically. DNS turns a name, such as a website, into an address. The default gateway is the way off the local network, often the router.",
          "A public IP address is reachable on the internet. A private IP address is used inside a LAN. You are not asked to design a network. You are asked to say whether the fault looks like the device, the Wi-Fi, the local network, DNS or the internet beyond the gateway.",
        ],
        16,
      ),
      reading(
        "it-net-tools",
        "Windows network troubleshooting",
        "Check a Windows connection with the tools that ship with the system.",
        [
          "Start with what you can see. Is Wi-Fi turned on? Is the cable clicked in? What does the network icon claim? Then read the configuration. ipconfig shows the address, the mask and the gateway. ping tests whether a device answers. nslookup asks DNS a question. The adapter page in Settings shows the same ideas without a command. The Windows troubleshooter is a clue, not a verdict.",
          "An address that starts 169.254 usually means the device did not receive DHCP. A normal private address with failed name lookups points at DNS. A missing or unreachable gateway means the device cannot find its way out. One application failing while others work points at that application.",
          "Write down the command or the screen, and what it showed. 'I ran the troubleshooter' is not a finding.",
        ],
        16,
        {
          prompt: "A laptop has an address starting 169.254. What does that suggest?",
          answer: "It probably did not get an address from DHCP. Treat that as a clue and confirm it, rather than reinstalling Windows.",
        },
      ),
      reading(
        "it-net-method",
        "Connectivity troubleshooting methodology",
        "Put a connectivity fault in one bucket before you change anything.",
        [
          "Use these buckets: the device itself, Wi-Fi, the local network, DNS, the internet beyond your network, or a single application or service. The bucket decides the next check.",
          "Change one thing at a time and write it down. If several people are affected, it is less likely to be one laptop's saved password. If only one website fails, think about DNS or that site before you reinstall an application.",
        ],
        12,
      ),
      reading(
        "it-net-scenarios",
        "Common networking support scenarios",
        "Recognise five everyday connectivity complaints and the first check for each.",
        [
          "The user cannot connect to Wi-Fi. Confirm the network name, whether other people can join, and whether the password was changed.",
          "The user has no internet. Check the IP address and the gateway, then whether other devices in the room are fine.",
          "The user is connected but websites will not open. Compare a failure that needs a name with what else on the machine still works, and check DNS.",
          "One computer fails while others work. Focus on that device's adapter, its saved Wi-Fi profile and any proxy setting before you blame the office line.",
          "The connection is slow or drops. Ask when, where in the building, and whether it is one application. Do not promise a cause you have not checked.",
        ],
        14,
      ),
      activity(
        "it-task-connect",
        "Assignment: connectivity scenarios",
        "assignment",
        "Classify connectivity faults and say what you would check next.",
        ["The scenarios and the submission box are on the assignment page."],
        { assignmentId: "it-connectivity" },
      ),
      activity(
        "it-quiz-2",
        "Week 2 quiz",
        "quiz",
        "Check your connectivity reasoning.",
        ["Five questions. The pass mark is 70%, so you need at least four correct."],
        { quizId: "it-week-2" },
      ),
    ],
  },
  {
    id: "it-w3",
    title: "Business IT support, Microsoft environment and security",
    week: 3,
    outcome: "Support users of everyday business tools and apply the security habits of a junior technician.",
    lessons: [
      reading(
        "it-m365-env",
        "The Microsoft workplace",
        "Recognise the Microsoft tools a typical office user is naming.",
        [
          "Many offices use Windows plus Microsoft 365 in a browser or in installed apps: mail, files, chat and meetings. You are supporting the person who uses those tools. You are not redesigning the organisation's tenant.",
          "When someone says 'Office is not working', ask which app, whether it is the installed app or the browser, and what they were trying to do. Outlook, Teams and OneDrive are different jobs.",
        ],
        12,
      ),
      reading(
        "it-accounts",
        "User accounts and access",
        "Handle account and password issues without weakening security.",
        [
          "A user account is the identity the person signs in with. Password help is a large part of first-line work: a password that expired, a password that was forgotten, a sign-in that locked. You follow the organisation's reset process. You do not ask someone to send a password in chat, and you do not tell them yours.",
          "Authentication is proving who you are. Authorisation is what you are allowed to do after that. Multi-factor authentication adds a second check, such as a prompt in an app.",
          "Microsoft Entra ID, at a support level, is the directory that holds work identities. Intune, at a support level, is how the organisation can manage devices. You will not administer either system here. You will learn to notice when a fault belongs to the account, to a device block, or to the local Windows session, and to escalate with that distinction.",
        ],
        16,
      ),
      reading(
        "it-m365-support",
        "Microsoft 365 user support",
        "Separate common Outlook, Teams and OneDrive complaints before you change a setting.",
        [
          "Outlook: separate 'I cannot sign in' from 'mail is not arriving' from 'I cannot find a folder'. Ask whether mail in the browser works when the installed app does not.",
          "Teams: separate a meeting-join problem from a chat sign-in problem. The wrong speaker or microphone explains many 'they cannot hear me' tickets. Check that with the user before you escalate the network.",
          "OneDrive: a sync problem often looks like a missing file. Ask whether the file is visible on the web, and whether the local folder shows a sync message. Do not tell someone to delete a local folder until you know the copies are safe.",
          "The sequence does not change because the logo did. What were you doing, what did you expect, what happened, and what changed?",
        ],
        16,
      ),
      reading(
        "it-security-support",
        "IT security for support technicians",
        "Apply the security habits expected of someone who handles other people's information.",
        [
          "You will see passwords, personal data and business files. Your habits are part of the organisation's security, even when your job title says support rather than security.",
          "Prefer the organisation's password process and multi-factor authentication. Treat unexpected links and attachments as suspicious until there is a reason not to. Malware is software that arrives through those messages, through untrusted downloads or through a tricked user. Keep the device updated. Lock the screen when you leave a desk. Do not browse a user's private files out of curiosity.",
          "Safe support means you can explain what you did. If a request feels like it bypasses a control — sharing a one-time code, turning off a prompt, emailing a spreadsheet of staff data — stop and escalate.",
        ],
        14,
      ),
      reading(
        "it-professional",
        "Professional IT support",
        "Communicate calmly and keep a clear boundary around your role.",
        [
          "Say what you know, what you will do next and when you will update the person. Explain a technical word before you rely on it. Avoid blame.",
          "A frustrated person usually wants to feel heard before they want a lecture. Repeat the impact in plain language, then take the next check.",
          "Confidentiality is not optional. Do not gossip about a ticket. When you escalate, hand over what you tried and what you saw, and stop experimenting on someone's machine past your authority.",
        ],
        12,
      ),
      activity(
        "it-task-security",
        "Assignment: support scenarios",
        "assignment",
        "Respond to account and security scenarios in writing.",
        ["Three short workplace situations are on the assignment page."],
        { assignmentId: "it-security-scenario" },
      ),
    ],
  },
  {
    id: "it-w4",
    title: "Helpdesk operations, ticketing and capstone",
    week: 4,
    outcome: "Run a ticket from the first note to a clear handover, then apply the whole path in a simulated workplace.",
    lessons: [
      reading(
        "it-tickets",
        "IT ticketing",
        "Describe a ticket's life from the moment it is opened to the moment it is closed.",
        [
          "A ticket is the record of a user's request. Incidents and service requests can live in the same tool and still be different kinds of work. Category, impact and priority tell a queue what to pick up. Impact is how much work or how many people are affected. Priority is how soon it needs attention. The two are related and they are not identical.",
          "A ticket has an owner. A typical life runs from new, to in progress, to waiting on someone, to resolved, to closed. Escalation moves it to another owner. Closing is justified when the user's outcome is confirmed, not when you are tired of the ticket.",
        ],
        14,
      ),
      reading(
        "it-notes",
        "Writing good ticket notes",
        "Write notes another technician can act on without calling you.",
        [
          "Record the complaint in the user's words. Then record the questions you asked and the answers. Record each test and what it showed, including the tests that ruled something out. Record the resolution in a sentence a colleague could reuse.",
          "A user update is a different paragraph from an internal note. The user needs plain language: what you found, what you changed and what they should do if it returns. The internal note needs the detail.",
          "A useful note answers five things. What was reported. What I checked. What I found. What I changed. What remains.",
        ],
        14,
      ),
      reading(
        "it-docs",
        "IT documentation",
        "Choose the right kind of document for the job.",
        [
          "A ticket note describes one case. A knowledge-base article is the reusable version: the symptoms, the checks and the fix, without one person's private details. A standard operating procedure is the agreed way to do a repeatable task. An onboarding checklist is what a new starter needs on day one. An offboarding checklist is what must be returned or removed when someone leaves, including accounts and equipment.",
          "Write so a new colleague can follow the page on a tired afternoon. If a step needs an administrator, say so, and do not hide it inside a junior's checklist.",
        ],
        12,
      ),
      reading(
        "it-tools",
        "Tools and resources",
        "Map any support tool back to the job it does, rather than to a brand name.",
        [
          "Teams are given different products. You might see a ticketing tool, a knowledge base, a remote-assistance tool and a password-reset process. The names change. The jobs do not: record the work, reuse a known fix, see a screen with the user's permission, and prove identity before a reset.",
          "This course does not assume you have a paid lab or a corporate tenant. Practise the thinking on the sample tickets. If a workplace later hands you a tool, ask which of those jobs it covers.",
        ],
        10,
      ),
      activity(
        "it-capstone",
        "Capstone: Nigerian Business Services Ltd",
        "assignment",
        "Apply the support path to a simulated workplace and leave a record of your reasoning.",
        [
          "The approved capstone uses a simulated company and about 10 to 15 tickets. This prototype asks you to work four of them in writing, plus a short knowledge-base article and an onboarding checklist. The brief is on the assignment page.",
        ],
        { assignmentId: "it-capstone" },
      ),
    ],
  },
];

const cybersecurity: Module[] = [
  {
    id: "cy-w1",
    title: "Cybersecurity foundations",
    week: 1,
    outcome: "Explain why cybersecurity matters at work and recognise common threats and controls.",
    lessons: [
      video(
        "cy-intro",
        "Introduction to cybersecurity",
        "Explain confidentiality, integrity and availability, and the idea of a control.",
        [
          "Cybersecurity is the work of protecting information and the systems that hold it, so the organisation can keep operating. It matters because a business runs on accounts, messages, files and devices that other people depend on.",
          "Three words organise a lot of the subject. Confidentiality: the right people can see it, and others cannot. Integrity: it has not been changed without authority, so you can trust it. Availability: the people who should use it can use it when they need to. Together they are called the CIA triad.",
          "A threat is something that could cause harm, such as a criminal, a mistake or a fire. A vulnerability is a weakness that a threat could use. Risk is the combination that helps a business decide what to do first. You are not asked to calculate a formal risk score on this course.",
          "A control is a measure that reduces risk. Preventive controls try to stop an event. Detective controls try to notice it. Corrective controls try to limit the damage and recover. A lock on an account is preventive. A log review is detective. A restore from backup is corrective.",
        ],
        18,
        20,
        {
          prompt: "Mail is encrypted so strangers cannot read it, but the file server has been down all morning. Which part of CIA is already failing?",
          answer: "Availability. Confidentiality may still be fine. The organisation cannot use the files when it needs them.",
        },
      ),
      reading(
        "cy-malware",
        "Malware and social engineering",
        "Recognise common malicious software and the tricks that ask a person to help an attack along.",
        [
          "Malware is software written to do harm or to act against the user's interests. A virus attaches to other files and spreads when those files are shared. A worm spreads on its own across a network. A trojan pretends to be something useful. Ransomware locks or encrypts files and demands payment. Spyware watches what people do. You do not need to analyse a sample to support a user. You need to recognise the signs and avoid making them worse.",
          "Social engineering is a trick aimed at a person rather than at a technical flaw. Phishing is the common form: a message that pretends to be a bank, a delivery, a manager or a vendor, and asks you to click, pay or type a password. Other tricks create urgency, fear or a false sense of authority.",
          "Safe practice is dull on purpose. Do not give a password or a one-time code to a message. Check unexpected requests using a channel you already trust, not the phone number in the message. Report it. Delete it. Do not forward it to colleagues 'so they can see'.",
        ],
        16,
      ),
      lab(
        "cy-lab-phish",
        "Lab: phishing detection",
        "Decide which messages are suspicious and say why, without opening a link.",
        [
          "You will not be given a live malicious link. The exercise uses descriptions of messages. Your job is the judgement a junior is trusted to make: what looks wrong, and what you would tell the user.",
        ],
        {
          title: "Phishing detection",
          file: "/guides/phishing-detection.txt",
          steps: [
            "Read each message description. Do not invent a link to visit.",
            "List the clues: sender, urgency, request for a secret, odd payment demand, mismatched story.",
            "Say what you would tell the user to do, and what you would not ask them to do.",
            "Say who you would report it to at work.",
          ],
        },
      ),
      activity(
        "cy-quiz-1",
        "Week 1 quiz",
        "quiz",
        "Check the foundation ideas.",
        ["Multiple choice and true or false. The pass mark is 70%."],
        { quizId: "cy-week-1" },
      ),
    ],
  },
  {
    id: "cy-w2",
    title: "Account, network and data security",
    week: 2,
    outcome: "Explain identity, access and everyday network protection in language a beginner can use at work.",
    lessons: [
      reading(
        "cy-iam",
        "Identity and access management",
        "Explain how accounts, passwords, multi-factor authentication and least privilege protect a workplace.",
        [
          "Identity and access management is how an organisation answers two questions. Who is this person? What are they allowed to do?",
          "Authentication is the proof of identity, such as a password plus a second factor. Authorisation is the permission that follows. A user account should belong to one person. Shared passwords make it impossible to say who did what, and they are a habit to retire.",
          "Least privilege means people receive the access their work needs, and no standing access beyond that. A junior support account is not an administrator account. The access life cycle runs from a careful start, through changes when the job changes, to removal when the person leaves. That removal is part of offboarding, not an optional tidy-up.",
        ],
        14,
      ),
      lab(
        "cy-lab-account",
        "Lab: secure a test account",
        "Plan how you would secure an account in a controlled practice environment.",
        [
          "Do this on a personal practice account or on paper. Do not change your workplace administrator settings, and do not weaken a real company's multi-factor authentication to 'see what happens'.",
        ],
        {
          title: "Secure a test account",
          file: "/guides/secure-a-test-account.txt",
          steps: [
            "Choose a practice account you control, or write the plan if you do not have one.",
            "Set a long password you do not reuse. Turn on a second factor if the service offers it.",
            "Note which recovery options exist, and which ones would be risky on a shared computer.",
            "Write the checks you would use before resetting someone else's password at work.",
          ],
        },
        20,
      ),
      reading(
        "cy-network",
        "Network security fundamentals",
        "Describe the protections around a network without designing one.",
        [
          "Network security is the set of choices that keep traffic appropriate: who can connect, what they can reach and how the organisation notices abuse. You will meet a simple picture of an office network, not a carrier design.",
          "A firewall decides which traffic to allow or refuse. A VPN is an encrypted path, often used so a remote person can reach a workplace network. Wi-Fi security starts with a current protected network, a passphrase that is not stuck to the wall, and a separate network for guests where the organisation provides one.",
          "Common threats at this level include someone connecting without permission, intercepting traffic on open Wi-Fi, or a device on the network being misused. Secure practice for a beginner is to use the network you were given, avoid open Wi-Fi for work passwords, and report a network that does not ask for the expected sign-in.",
        ],
        14,
      ),
      lab(
        "cy-lab-net",
        "Lab: basic network investigation",
        "Read what ordinary Windows commands show you about your own machine.",
        [
          "ipconfig, ping, nslookup, tracert and netstat are diagnostic tools. Use them on your own computer to understand your connection. Do not aim them at systems you do not own, and do not use them to look for a way in.",
        ],
        {
          title: "Basic network investigation",
          file: "/guides/network-investigation.txt",
          steps: [
            "Run ipconfig and write down your address and gateway.",
            "Ping the gateway and note whether it answers.",
            "Use nslookup on a well-known public name and say what came back.",
            "Open netstat only far enough to see that the computer has connections. Do not paste a full list into a ticket.",
            "State which tool you would use first if a user could not open websites.",
          ],
        },
        25,
      ),
    ],
  },
  {
    id: "cy-w3",
    title: "Endpoint and data security",
    week: 3,
    outcome: "Protect a computer and handle information with a classification habit.",
    lessons: [
      reading(
        "cy-endpoint",
        "Endpoint security",
        "Explain how a workplace protects the computers people actually use.",
        [
          "An endpoint is a device a person uses: a laptop, a desktop, a phone. Endpoint security is the set of controls on that device. For Windows, that includes a current system, a signed-in user who is not an administrator for daily work, and disk encryption where the organisation has turned it on.",
          "Antivirus and endpoint protection look for known malicious software and for suspicious behaviour. EDR is a fuller kind of detection and response used by security teams. You should know the name and know that a junior does not switch it off to 'make an app install'. A host firewall controls traffic on the device itself.",
          "Updates and patches close known weaknesses. Delaying them because a restart is inconvenient is a support conversation, not a reason to hide them. If a control blocks a user, you record the block and follow the organisation's exception process. You do not quietly disable the control.",
        ],
        16,
      ),
      lab(
        "cy-lab-endpoint",
        "Lab: Windows endpoint checklist",
        "Complete a defensive checklist on your own Windows device, or as a written plan.",
        [
          "The checklist asks what is already true of the device. It does not ask you to turn protections off, and it does not ask you to download a security tool from a link in a message.",
        ],
        {
          title: "Windows endpoint security checklist",
          file: "/guides/endpoint-security-checklist.txt",
          steps: [
            "Check whether Windows Update is current and whether a restart is waiting.",
            "Check that real-time protection is on. Do not disable it.",
            "Note whether the daily account is a standard user.",
            "See whether the screen locks after a short idle time.",
            "Write one item you would escalate rather than change yourself.",
          ],
        },
      ),
      reading(
        "cy-data",
        "Data security and protection",
        "Handle personal and business information with a simple classification habit.",
        [
          "Data security is how information is looked after through its life: who can see it, where it is stored, how it is sent and how it is removed. Personal data (often called PII) is information that identifies a person, such as a name with a phone number, an address or a national identification number. Nigerian workplaces have duties around personal data. When you are unsure, treat it as sensitive and ask.",
          "Classification is a label that tells colleagues how careful to be. A simple set is enough for this course: public, internal, confidential. Public can be shared. Internal stays inside the organisation. Confidential is limited to the people who need it.",
          "Backups are copies you can return to. They only help if they exist, if someone has tested a restore, and if the backup is not the only copy sitting on the same laptop. Cloud storage is still storage: the same care about sharing links applies. DLP, data loss prevention, is the family of tools that warn or block when sensitive files are sent the wrong way. You may see a warning from such a tool. Do not try to bypass it.",
        ],
        16,
      ),
      lab(
        "cy-lab-data",
        "Lab: data classification",
        "Label sample documents and say how each should be shared.",
        [
          "The documents are described in the guide. They are fictional. Do not use real customer or staff lists for practice.",
        ],
        {
          title: "Data classification",
          file: "/guides/data-classification.txt",
          steps: [
            "Read each item: a public course leaflet, an internal rota, a spreadsheet of staff bank details, a password list.",
            "Label each one public, internal or confidential.",
            "Say whether chat, email or a locked folder is appropriate.",
            "Say which item you would refuse to move until a manager confirmed the request.",
          ],
        },
        20,
      ),
    ],
  },
  {
    id: "cy-w4",
    title: "Security operations and incident response",
    week: 4,
    outcome: "Describe how a team notices an incident and how a beginner should report and support the response.",
    lessons: [
      reading(
        "cy-monitoring",
        "Security monitoring and operations",
        "Explain what a security operations team is looking at, in beginner language.",
        [
          "Security operations is the ongoing work of watching for trouble and responding to it. Monitoring uses signals from systems: sign-in events, malware alerts, and other logs. A log is a record a system writes about what happened.",
          "A SIEM is a tool that collects those records in one place so they can be searched. A SOC is the team, or the function, that watches and responds. An alert is a signal that something matched a rule. Triage is deciding whether the alert needs action now, later or not at all. Many alerts are routine. The skill is to avoid both panic and shrugging.",
          "A junior's part is usually to notice, to preserve what they can see and to report. It is not to investigate a live attack on a system they do not own.",
        ],
        14,
      ),
      lab(
        "cy-lab-logs",
        "Lab: reading a small log",
        "Read a short fictional log and say what you would report.",
        [
          "The guide contains a few made-up lines. They are not from a real system. You are practising the habit of quoting what the record says, rather than inventing a story around it.",
        ],
        {
          title: "Basic log investigation",
          file: "/guides/basic-log.txt",
          steps: [
            "Read the sample lines in the guide.",
            "Say what each line claims, in a sentence.",
            "Say which line you would show to a senior first, and why.",
            "Do not add events that are not written down.",
          ],
        },
        20,
      ),
      reading(
        "cy-incident",
        "Incident response",
        "Describe what a security incident is and what a beginner should do in the first hour.",
        [
          "A security incident is an event that threatens confidentiality, integrity or availability and needs a managed response. Examples include a stolen laptop, a mailbox sending messages the owner did not write, or a person who clicked a phishing link and typed their password.",
          "A common life cycle is: identify, report, contain, eradicate, recover, and learn. Containment limits the spread. Eradication removes the cause. Recovery returns the service. Lessons learned change the checklist so the same mess is less likely.",
          "Your first moves, as a beginner, are small and strict. Stop the user from clicking further or paying anyone. Do not turn the machine off if you were told to leave it running for the people who investigate. Do not delete messages that are evidence. Write down the time, what the user did and what you told them. Report it on the path the organisation named. Then stop.",
        ],
        16,
      ),
      lab(
        "cy-lab-click",
        "Lab: user clicked a phishing link",
        "Write the first response to a colleague who clicked and then typed a password.",
        [
          "This is a controlled scenario. You produce a report and a user message. You do not build a copy of the phishing page, and you do not test the user's password anywhere.",
        ],
        {
          title: "User clicked a phishing link",
          file: "/guides/phishing-click-incident.txt",
          steps: [
            "Tell the user what to stop doing.",
            "List the facts you would record: time, what they clicked, whether they typed a password, whether they paid.",
            "Say how you would report it.",
            "Say one action you would leave to the security contact, and why.",
          ],
        },
      ),
      activity(
        "cy-capstone",
        "Capstone scenario",
        "assignment",
        "Apply the four weeks to one incident, including your reasoning and who you would escalate to.",
        [
          "The capstone is assessed on recognition, risk, safe recommendations, use of the evidence you were given, and documentation. It is not assessed on offensive technique. The brief is on the assignment page.",
        ],
        { assignmentId: "cy-capstone" },
      ),
    ],
  },
];

const spreadsheets: Module[] = [
  {
    id: "ss-1",
    title: "Sheets for everyday operations",
    week: 1,
    outcome: "Use a spreadsheet to track a simple operations list without breaking the data.",
    lessons: [
      reading(
        "ss-tables",
        "One row, one record",
        "Set out a sheet so each row is one item and each column is one fact.",
        [
          "This is an example course so the prototype can show a paid checkout. It is not one of the approved launch curricula.",
          "A useful sheet has a header row, one fact in each column and one record in each row. Merged cells and colours are not a structure. If a support team tracks loans of equipment, the columns might be item, serial number, who has it and the date.",
        ],
        10,
      ),
      reading(
        "ss-checks",
        "Checks before you share",
        "Look for broken formulas and private data before a file leaves your desk.",
        [
          "Sort only when you know the rows will stay whole. Scan for personal data that does not belong in a shared tracker. Export a copy if the original must stay put.",
        ],
        10,
      ),
      activity(
        "ss-task",
        "Assignment: equipment tracker",
        "assignment",
        "Describe how you would build a small equipment tracker.",
        ["Submit a short written design. No file of real staff data."],
        { assignmentId: "ss-tracker" },
      ),
    ],
  },
];

const networkingDraft: Module[] = [
  {
    id: "net-draft",
    title: "Outline only",
    week: 1,
    outcome: "This draft is not ready for learners.",
    lessons: [
      reading(
        "net-draft-1",
        "Draft outline",
        "Hold a place in the builder for an unpublished course.",
        [
          "Networking Basics is an example draft. It is not an approved curriculum and it does not appear in the public catalogue.",
        ],
        5,
      ),
    ],
  },
];

const cloudReview: Module[] = [
  {
    id: "cloud-review",
    title: "Submitted outline",
    week: 1,
    outcome: "A course manager can read this outline and approve or return it.",
    lessons: [
      reading(
        "cloud-1",
        "What learners would be able to do",
        "Show the approval queue a course that is under review.",
        [
          "Cloud Literacy is an example course sitting in 'Under review'. Publishing it is a course manager's decision in this prototype. It is not an approved curriculum.",
        ],
        5,
      ),
    ],
  },
];

const archivedIntro: Module[] = [
  {
    id: "old-intro",
    title: "Retired introduction",
    week: 1,
    outcome: "Keep a historical outline for past enrolments.",
    lessons: [
      reading(
        "old-1",
        "Archived lesson",
        "Show that an archived course stays on record.",
        [
          "Intro to Computers (2024) is archived. It stays out of the catalogue. A past enrolment can still be looked up by staff.",
        ],
        5,
      ),
    ],
  },
];

export const curricula: Record<string, Module[]> = {
  "it-support-helpdesk": itSupport,
  "cybersecurity-fundamentals": cybersecurity,
  "spreadsheets-for-support": spreadsheets,
  "networking-basics": networkingDraft,
  "cloud-literacy": cloudReview,
  "intro-to-computers-2024": archivedIntro,
};

export function lessonIds(slug: string): string[] {
  return (curricula[slug] ?? []).flatMap((mod) => mod.lessons.map((lesson) => lesson.id));
}
