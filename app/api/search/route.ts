import { NextResponse } from "next/server";

type OLDoc = { key?: string; title?: string; author_name?: string[]; cover_i?: number };

/** Search Open Library by title or author. Results are works, so each story appears once. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return NextResponse.json({ results: [] });

  const url = new URL("https://openlibrary.org/search.json");
  url.searchParams.set("q", q);
  url.searchParams.set("limit", "12");
  url.searchParams.set("fields", "key,title,author_name,cover_i");

  try {
    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) throw new Error("search failed");
    const json = (await res.json()) as { docs?: OLDoc[] };
    const seen = new Set<string>();
    const results = (json.docs ?? [])
      .filter((d) => d.key && d.title)
      .filter((d) => (seen.has(d.key!) ? false : (seen.add(d.key!), true)))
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
