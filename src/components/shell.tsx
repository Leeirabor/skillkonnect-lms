"use client";

import { Logo } from "@/components/logo";
import { brand } from "@/lib/copy";
import { useDemo, type Profile } from "@/lib/demo-store";
import { cx } from "@/lib/format";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

const homes: Record<string, string> = {
  student: "/student",
  instructor: "/instructor",
  course_manager: "/manage",
  admin: "/admin",
  support_officer: "/support",
};

export function DemoBar() {
  const demo = useDemo();
  const router = useRouter();
  const pathname = usePathname();
  if (!demo.demoMode) return null;

  return (
    <div className="on-dark bg-navy text-white">
      <div className="wrap flex flex-wrap items-center gap-2 py-2">
        <p className="text-sm font-semibold">Demo</p>
        <label className="flex min-w-[12rem] flex-1 items-center gap-2 text-sm sm:flex-none">
          <span>Role</span>
          <select
            className="h-11 min-w-0 flex-1"
            value={demo.role}
            onChange={(event) => {
              const role = event.target.value as typeof demo.role;
              demo.setRole(role);
              const inWorkspace = ["/student", "/instructor", "/manage", "/admin", "/learn"].some((prefix) =>
                pathname.startsWith(prefix),
              );
              if (inWorkspace) router.push(homes[role]);
            }}
          >
            <option value="student">Student</option>
            <option value="instructor">Instructor</option>
            <option value="course_manager">Course manager</option>
            <option value="admin">Admin</option>
          </select>
        </label>
        <Link href="/prototype" className="min-h-11 inline-flex items-center text-sm font-semibold text-white">
          All screens
        </Link>
      </div>
    </div>
  );
}

const publicLinks = [
  { href: "/catalogue", label: "Courses" },
  { href: "/pricing", label: "Pricing" },
  { href: "/faq", label: "FAQ" },
];

function ProfileAvatar({ url, initials }: { url: string | null; initials: string }) {
  const [failed, setFailed] = useState(false);
  return url && !failed ? <img src={url} alt="" className="h-full w-full object-cover" onError={() => setFailed(true)} /> : <span>{initials}</span>;
}

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const demo = useDemo();
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const [globalSearch, setGlobalSearch] = useState("");
  const open = menuPath === pathname;
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const account = demo.signedIn ? { href: "/profile", label: "Profile" } : null;
  const learningLink = demo.signedIn && demo.role === "student" ? ["/student", "My courses"] : demo.signedIn && demo.role === "instructor" ? ["/instructor", "My courses"] : null;
  const submitSearch = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); const term = globalSearch.trim(); if (term) router.push(`/catalogue?q=${encodeURIComponent(term)}`); else router.push("/catalogue"); setMenuPath(null); };
  const initials = demo.profile.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "U";

  return (
    <header className="site-header">
      <div className="wrap flex items-center gap-3 py-2">
        <Link href="/" className="inline-flex min-h-11 items-center text-inherit no-underline" aria-label="SkillKonnect home">
          <Logo />
        </Link>
        <p className="desktop-only m-0 text-sm text-muted">A Leenkonnect company</p>
        <form className="header-search desktop-only" role="search" onSubmit={submitSearch}>
          <label className="sr-only" htmlFor="global-course-search">Search all courses</label>
          <input id="global-course-search" type="search" value={globalSearch} onChange={(event) => setGlobalSearch(event.target.value)} placeholder="Search courses and topics" />
          <button type="submit" aria-label="Search courses">⌕</button>
        </form>
        <nav className="desktop-only ml-auto flex items-center gap-1" aria-label="Main">
          {publicLinks.map((link) => (
            <Link key={link.href} href={link.href} className="nav-link" aria-current={pathname === link.href ? "page" : undefined}>
              {link.label}
            </Link>
          ))}
          {learningLink ? <Link href={learningLink[0]} className="nav-link" aria-current={pathname.startsWith(learningLink[0]) ? "page" : undefined}>{learningLink[1]}</Link> : !demo.signedIn ? <Link href="/apply" className="nav-link">Teach</Link> : null}
          {account ? <Link href="/notifications" className="relative ml-1 inline-flex h-10 w-10 items-center justify-center rounded-full text-inherit no-underline hover:bg-surface" aria-label={`Notifications, ${demo.unreadNotificationCount} unread`} title="Notifications">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>
            {demo.unreadNotificationCount > 0 ? <span className="absolute right-0 top-0 inline-flex min-w-5 h-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">{demo.unreadNotificationCount > 99 ? "99+" : demo.unreadNotificationCount}</span> : null}
          </Link> : null}
          {account ? (
            <Link href={account.href} className="ml-2 inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-line bg-surface font-semibold text-sm text-inherit no-underline" aria-label="Open your profile" title={account.label}>
              <ProfileAvatar key={demo.profile.avatarUrl ?? "no-photo"} url={demo.profile.avatarUrl} initials={initials} />
            </Link>
          ) : (
            <Link href="/login" className="btn btn-primary ml-2">
              Log in
            </Link>
          )}
        </nav>
        <button type="button" className="btn btn-secondary mobile-only ml-auto px-3" aria-expanded={open} onClick={() => setMenuPath(pathname)}>
          Menu
        </button>
      </div>
      <dialog
        ref={dialogRef}
        className="menu"
        aria-label="Menu"
        onClose={() => setMenuPath(null)}
        onClick={(event) => {
          if (event.target === dialogRef.current) setMenuPath(null);
        }}
      >
        <div className="mb-4 flex items-center justify-between">
          <Logo />
          <button type="button" className="btn btn-secondary px-3" onClick={() => setMenuPath(null)}>
            Close
          </button>
        </div>
        <form className="header-search mobile-search mb-3" role="search" onSubmit={submitSearch}>
          <label className="sr-only" htmlFor="mobile-global-course-search">Search all courses</label>
          <input id="mobile-global-course-search" type="search" value={globalSearch} onChange={(event) => setGlobalSearch(event.target.value)} placeholder="Search courses and topics" />
          <button type="submit">Search</button>
        </form>
        <nav className="grid" aria-label="Mobile">
          {publicLinks.map((link) => (
            <Link key={link.href} href={link.href} className="nav-link" onClick={() => setMenuPath(null)}>
              {link.label}
            </Link>
          ))}
          {learningLink ? <Link href={learningLink[0]} className="nav-link" onClick={() => setMenuPath(null)}>{learningLink[1]}</Link> : !demo.signedIn ? <Link href="/apply" className="nav-link" onClick={() => setMenuPath(null)}>Teach</Link> : null}
          {account ? <Link href="/notifications" className="nav-link flex items-center gap-2" onClick={() => setMenuPath(null)}><svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>Notifications{demo.unreadNotificationCount > 0 ? <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs text-white">{demo.unreadNotificationCount > 99 ? "99+" : demo.unreadNotificationCount}</span> : null}</Link> : null}
          {account ? (
            <Link href={account.href} className="nav-link" onClick={() => setMenuPath(null)}>
              {account.label}
            </Link>
          ) : (
            <Link href="/login" className="nav-link" onClick={() => setMenuPath(null)}>
              Log in
            </Link>
          )}
          {demo.demoMode ? (
            <Link href="/prototype" className="nav-link" onClick={() => setMenuPath(null)}>
              All screens
            </Link>
          ) : null}
        </nav>
      </dialog>
    </header>
  );
}

export function Footer() {
  const demo = useDemo();
  const whatsapp = demo.settings.whatsapp || brand.whatsappUrl;
  const showCommunity = !demo.viewer.under18;
  return (
    <footer className="no-print mt-auto border-t border-line bg-white">
      <div className="wrap grid gap-6 py-8 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo />
          <p className="mt-3 font-display text-lg font-bold">Learn. Build. Grow.</p>
          <p className="hint mt-1">Your pathway into technology.</p>
          <p className="mt-3 text-sm">A Leenkonnect company. SkillKonnect is owned by Leenkonnect Solutions and starts in Nigeria.</p>
        </div>
        <div>
          <h2 className="text-base">Learn</h2>
          <ul className="mt-2 grid gap-1 p-0">
            <li><Link href="/catalogue">Course catalogue</Link></li>
            <li><Link href="/pricing">Subscriptions</Link></li>
            <li><Link href="/faq">FAQ and refunds</Link></li>
            <li><Link href="/verify">Check a certificate</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-base">Community and teaching</h2>
          <ul className="mt-2 grid gap-1 p-0">
            {showCommunity ? <li><a href={whatsapp}>WhatsApp community (18+)</a></li> : <li>WhatsApp is hidden on accounts under 18.</li>}
            <li><Link href="/apply">Apply to teach</Link></li>
            <li><Link href="/help">Contact support</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-base">Legal</h2>
          <ul className="mt-2 grid gap-1 p-0">
            <li><Link href="/terms">Terms</Link></li>
            <li><Link href="/privacy">Privacy</Link></li>
            <li><Link href="/refund-policy">Refund policy</Link></li>
            <li><Link href="/instructor-terms">Instructor terms</Link></li>
            <li><Link href="/community-guidelines">Community guidelines</Link></li>
            <li><Link href="/cookies">Cookies</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}

export function Workspace({
  title,
  lede,
  children,
}: {
  title: string;
  lede?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const demo = useDemo();
  const role = demo.role;
  const links =
    role === "instructor"
      ? [
          ["/instructor", "My courses"],
          ["/instructor/submissions", "Submissions"],
          ["/instructor/students", "Students"],
          ...(demo.cohortsEnabled ? [["/instructor/cohorts", "Cohorts"] as [string, string]] : []),
          ["/instructor/earnings", "Earnings"],
          ["/instructor/portfolio", "Portfolio reviews"],
          ["/notifications", "Notifications"],
          ["/profile", "Profile and payout account"],
        ]
      : role === "support_officer"
        ? [
            ["/support", "Support requests"],
            ["/notifications", "Notifications"],
            ["/profile", "Profile"],
          ]
        : role === "course_manager"
        ? [
            ["/manage", "Overview"],
            ["/manage/courses", "Course approvals"],
            ["/manage/instructors", "Instructor applications"],
            ["/manage/enrolments", "Enrolments"],
            ...(demo.cohortsEnabled ? [["/manage/cohorts", "Assigned cohorts"] as [string, string]] : []),
            ["/manage/submissions", "Submissions to grade"],
            ["/manage/portfolio", "Portfolio reviews"],
            ["/notifications", "Notifications"],
            ["/profile", "Profile"],
          ]
        : role === "admin"
          ? [
              ["/admin", "Overview"],
              ["/admin/users", "Users"],
              ["/admin/instructors", "Instructors"],
              ["/admin/courses", "Courses"],
              ...(demo.cohortsEnabled ? [["/admin/cohorts", "Cohort management"] as [string, string]] : []),
              ["/admin/enrolments", "Enrolments"],
              ["/admin/transactions", "Transactions"],
              ["/admin/subscriptions", "Subscriptions"],
              ["/admin/certificates", "Certificates"],
              ["/admin/guardians", "Guardian consent"],
              ["/admin/support", "Support"],
              ["/notifications", "Notifications"],
              ["/admin/audit", "Audit log"],
              ["/admin/settings", "Prices and settings"],
              ["/profile", "Profile"],
            ]
          : [
              ["/student", "My courses"],
              ["/catalogue", "Course catalogue"],
              ...(demo.cohortsEnabled ? [["/student/cohorts", "Cohorts"] as [string, string]] : []),
              ["/student/growth", "Career growth"],
              ["/student/certificates", "Certificates"],
              [`/portfolio/${demo.profile.slug || "me"}`, "Portfolio"],
              ["/student/payments", "Payments"],
              ["/community", "Community"],
              ["/notifications", "Notifications"],
              ["/profile", "Profile"],
            ];

  return (
    <div className="wrap py-6">
      <div className="workspace">
        <nav className="no-print mb-4 flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible" aria-label="Section">
          {links.map(([href, label]) => (
            <Link key={href} href={href} className="side-link" aria-current={pathname === href ? "page" : undefined}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="min-w-0">
          <h1 className="text-3xl">{title}</h1>
          {lede ? <p className="lede mt-2">{lede}</p> : null}
          <div className="mt-5">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function PageIntro({ title, lede, children }: { title: string; lede?: string; children?: React.ReactNode }) {
  return (
    <div className="wrap py-6">
      <h1 className="text-3xl">{title}</h1>
      {lede ? <p className="lede mt-2">{lede}</p> : null}
      {children ? <div className="mt-5">{children}</div> : null}
    </div>
  );
}

export function useActor() {
  return useDemo().viewerId;
}

export type { Profile };

export function StatusBadge({ status }: { status: string }) {
  const label = status.replaceAll("_", " ");
  const tone =
    status === "published" || status === "graded" || status === "approved" || status === "paid" || status === "active" || status === "resolved" || status === "free" || status === "completed"
      ? "badge-free"
      : status === "under_review" || status === "revision_requested" || status === "waiting" || status === "pending" || status === "cancels_at_period_end"
        ? "badge-amber"
        : status === "archived" || status === "draft" || status === "not_started" || status === "suspended"
          ? "badge-muted"
          : status === "failed" || status === "returned" || status === "refunded"
            ? "badge-red"
            : "badge-outline";
  return <span className={cx("badge capitalize", tone)}>{label}</span>;
}
