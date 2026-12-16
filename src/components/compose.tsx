"use client";

import { categories } from "@/lib/copy";
import { useDemo } from "@/lib/demo-store";
import { setupAdminAction } from "@/server/actions";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function CreateCourseForm({ canPublish }: { canPublish: boolean }) {
  const demo = useDemo();
  const router = useRouter();
  const [error, setError] = useState("");
  return (
    <form
      className="card stack"
      onSubmit={async (event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const result = await demo.createCourse({
          title: String(data.get("title") ?? ""),
          summary: String(data.get("summary") ?? ""),
          category: String(data.get("category") ?? "IT support"),
          priceNaira: Number(data.get("price") ?? 0),
          subscriptionEligible: data.get("eligible") === "on",
          publish: canPublish && data.get("publish") === "on",
        });
        if (!result.ok) {
          setError(result.error);
          return;
        }
        router.push(`/instructor/courses/${result.slug}`);
      }}
    >
      <h2>New course</h2>
      <label className="field">
        <span>Title</span>
        <input name="title" required minLength={3} />
      </label>
      <label className="field">
        <span>Summary</span>
        <textarea name="summary" required minLength={10} />
      </label>
      <label className="field">
        <span>Category</span>
        <select name="category">
          {categories.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Price in naira</span>
        <input name="price" type="number" min={0} step={1} defaultValue={0} required />
        <span className="hint">0 is free. An outside instructor’s paid course must be between ₦5,000 and ₦15,000.</span>
      </label>
      {canPublish ? (
        <label className="flex min-h-11 items-center gap-2">
          <input name="eligible" type="checkbox" className="h-5 w-5" />
          Include in the Leenkonnect subscription
        </label>
      ) : null}
      {canPublish ? (
        <label className="flex min-h-11 items-center gap-2">
          <input name="publish" type="checkbox" className="h-5 w-5" />
          Publish now
        </label>
      ) : (
        <p className="hint">The course starts as a draft. Submit it for review when it is ready. An administrator publishes it.</p>
      )}
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      <button className="btn btn-primary" type="submit">
        Create course
      </button>
    </form>
  );
}

export function SetupForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  return (
    <div className="wrap py-8">
      <div className="mx-auto grid max-w-lg gap-4">
        <h1 className="text-3xl">Create the first administrator</h1>
        <p>This page is available only while no administrator exists. Choose a password you will keep. It is not stored in the source code.</p>
        <form
          className="card stack"
          onSubmit={async (event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const password = String(data.get("password") ?? "");
            if (password !== String(data.get("confirm") ?? "")) {
              setError("The two passwords do not match.");
              return;
            }
            const result = await setupAdminAction({ name: String(data.get("name") ?? ""), email: String(data.get("email") ?? ""), password });
            if (!result.ok) {
              setError(result.error);
              return;
            }
            router.push("/admin");
            router.refresh();
          }}
        >
          <label className="field">
            <span>Full name</span>
            <input name="name" autoComplete="name" required />
          </label>
          <label className="field">
            <span>Email</span>
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label className="field">
            <span>Password</span>
            <div className="flex gap-2">
              <input className="min-w-0 flex-1" name="password" type={showPassword ? "text" : "password"} autoComplete="new-password" required minLength={8} />
              <button className="btn btn-secondary" type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </label>
          <label className="field">
            <span>Confirm password</span>
            <input name="confirm" type={showPassword ? "text" : "password"} autoComplete="new-password" required />
          </label>
          {error ? (
            <p className="error" role="alert">
              {error}
            </p>
          ) : null}
          <button className="btn btn-primary" type="submit">
            Create administrator
          </button>
        </form>
      </div>
    </div>
  );
}
