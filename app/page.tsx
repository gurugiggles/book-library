import Link from "next/link";
import RememberedLibraries from "@/components/RememberedLibraries";

export default function Home() {
  return (
    <main className="wrap">
      <div className="stack center" style={{ paddingTop: 40, gap: 20 }}>
        <h1 style={{ fontSize: 40 }}>A little library for the books your kid already loves.</h1>
        <p className="muted" style={{ fontSize: 17 }}>
          Add your shelf, share one link, and let family skip the duplicates. No accounts, no sign-in.
        </p>
        <RememberedLibraries />
        <div className="stack center" style={{ gap: 4 }}>
          <Link href="/create" className="btn" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }}>
            Create your library
          </Link>
          <Link href="/find" className="lnk">Find my library</Link>
        </div>
        <div style={{ height: 12, width: "100%", background: "var(--wood)", borderRadius: 4, marginTop: 20 }} />
      </div>
    </main>
  );
}
