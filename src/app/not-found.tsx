import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-5 py-24 text-center">
      <h1 className="font-display text-2xl font-semibold">This page doesn&apos;t exist</h1>
      <p className="mt-4 text-muted">The link may be mistyped, or the contestant may no longer be listed.</p>
      <Link href="/#contestants" className="btn btn-primary mt-8">See all contestants</Link>
    </div>
  );
}
