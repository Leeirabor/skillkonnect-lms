const CHOICE = "sk_cookies";

export function analyticsChoice(): "essential" | "analytics" | "" {
  if (typeof document === "undefined") return "";
  const row = document.cookie.split("; ").find((item) => item.startsWith(`${CHOICE}=`));
  const value = row?.slice(CHOICE.length + 1) ?? "";
  return value === "analytics" || value === "essential" ? value : "";
}

export function track(event: string, detail?: Record<string, string>) {
  if (analyticsChoice() !== "analytics") return;
  void event;
  void detail;
}
