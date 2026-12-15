type Tone = "default" | "inverse";

export function Mark({
  tone = "default",
  className = "h-9 w-9",
}: {
  tone?: Tone;
  className?: string;
}) {
  const k = tone === "inverse" ? "#FFFFFF" : "#142C46";
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <path
        d="M15.5 8.2H8.2C5.4 8.2 3.8 10.1 3.8 12.6c0 2.6 1.8 3.9 5.6 4.8 3.5.8 5.2 1.8 5.2 4.2 0 2.6-2.2 4.6-6 4.6-2 0-3.7-.6-4.8-1.5"
        fill="none"
        stroke="#20BFA9"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M20 7.2v21.2M20.2 17.4 30.2 8.2M20.2 17.4 30.2 27.6"
        fill="none"
        stroke={k}
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({
  tone = "default",
  compact = false,
}: {
  tone?: Tone;
  compact?: boolean;
}) {
  const skill = tone === "inverse" ? "#FFFFFF" : "#142C46";
  return (
    <span className="inline-flex items-center gap-2">
      <Mark tone={tone} />
      {compact ? null : (
        <span className="font-display text-[1.35rem] leading-none font-bold tracking-tight">
          <span style={{ color: skill }}>Skill</span>
          <span style={{ color: "#20BFA9" }}>Konnect</span>
        </span>
      )}
    </span>
  );
}
