"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="wrap py-16">
      <h1 className="text-3xl">This screen hit a problem</h1>
      <p className="lede mt-2">The prototype could not finish loading this page. Your sample data is still in the browser.</p>
      <button type="button" className="btn btn-primary mt-4" onClick={() => reset()}>
        Try again
      </button>
    </div>
  );
}
