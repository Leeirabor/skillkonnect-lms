import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap py-16">
      <h1 className="text-3xl">Page not found</h1>
      <p className="lede mt-2">That address is not part of this prototype.</p>
      <Link className="btn btn-primary mt-4" href="/catalogue">
        Browse courses
      </Link>
    </div>
  );
}
