"use client";

import { useMemo, useSyncExternalStore } from "react";

const KEY = "sk_recent_courses";
const EVENT = "sk-recent-courses";

function readRecentCourses(): string {
  try {
    return window.localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(EVENT, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(EVENT, listener);
  };
}

export function useRecentCourses(): string[] {
  const stored = useSyncExternalStore(subscribe, readRecentCourses, () => "[]");
  return useMemo(() => {
    try {
      const value: unknown = JSON.parse(stored);
      return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string").slice(0, 8) : [];
    } catch {
      return [];
    }
  }, [stored]);
}

export function rememberRecentCourse(slug: string) {
  try {
    const value: unknown = JSON.parse(readRecentCourses());
    const previous = Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
    window.localStorage.setItem(KEY, JSON.stringify([slug, ...previous.filter((item) => item !== slug)].slice(0, 8)));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    // Browsing history is optional when browser storage is unavailable.
  }
}
