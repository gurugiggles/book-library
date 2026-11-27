import Link from "next/link";

/** What anyone with the link of a deleted (or unknown) library sees. */
export default function Closed() {
  return (
    <main className="wrap">
      <div className="stack center" style={{ paddingTop: 56, gap: 14 }}>
        <h1 style={{ fontSize: 34 }}>This library has closed its doors.</h1>
        <p className="muted" style={{ fontSize: 17 }}>
          The family who kept it has taken it down. If you were shopping for a gift, a quick message to them is the best way to
          find out what&apos;s on the shelf now.
        </p>
        <Link href="/create" className="btn" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }}>
          Start a library of your own
        </Link>
      </div>
    </main>
  );
}
