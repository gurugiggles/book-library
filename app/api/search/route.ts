import { NextResponse } from "next/server";
import { OLDoc, rankDocs } from "@/lib/rank";

const FIELDS = "key,title,author_name,cover_i,edition_count";

async function ol(params: Record<string, string>): Promise<OLDoc[]> {
  const url = new URL("https://openlibrary.org/search.json");
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set("limit", "25");
  url.searchParams.set("fields", FIELDS);
  const res = await fetch(url, { next: { revalidate: 3600 } });
  if (!res.ok) throw new Error("search failed");
  return ((await res.json()) as { docs?: OLDoc[] }).docs ?? [];
}

/**
 * Search Open Library by title or author. Results are works, so each story appears once.
 * Runs a title-focused query and a general query in parallel, merges them, and re-ranks locally
 * so title matches beat incidental matches in descriptions/subjects.
 */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return NextResponse.json({ results: [] });

  try {
    const [byTitle, general] = await Promise.allSettled([ol({ title: q }), ol({ q })]);
    if (byTitle.status === "rejected" && general.status === "rejected") throw new Error("search failed");
    const docs = [
      ...(byTitle.status === "fulfilled" ? byTitle.value : []),
      ...(general.status === "fulfilled" ? general.value : []),
    ];

    const seen = new Set<string>();
    const unique = docs
      .filter((d) => d.key && d.title)
      .filter((d) => (seen.has(d.key!) ? false : (seen.add(d.key!), true)));

    const results = rankDocs(unique, q)
      .slice(0, 12)
      .map((d) => ({
        work_key: d.key!,
        title: d.title!,
        author: d.author_name?.[0] ?? "Unknown author",
        cover_url: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : null,
      }));
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ error: "Search is having a moment. Try again." }, { status: 502 });
  }
}
