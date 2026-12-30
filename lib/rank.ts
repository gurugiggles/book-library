export type OLDoc = { key?: string; title?: string; author_name?: string[]; cover_i?: number; edition_count?: number };

const norm = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();

/** Higher = better match. Rewards title matches over incidental matches elsewhere, plus popularity as a tie-break. */
export function score(doc: OLDoc, query: string): number {
  const q = norm(query);
  const title = norm(doc.title ?? "");
  const author = norm((doc.author_name ?? []).join(" "));
  const tokens = q.split(" ").filter(Boolean);
  if (!tokens.length) return 0;

  let s = 0;
  if (title === q) s += 100;
  else if (title.startsWith(q)) s += 70;
  else if (title.includes(q)) s += 50;

  const inTitle = tokens.filter((t) => title.includes(t)).length;
  const inAuthor = tokens.filter((t) => author.includes(t)).length;
  s += (inTitle / tokens.length) * 30;
  // Query that is really an author name (e.g. "eric carle"): reward author coverage.
  s += (inAuthor / tokens.length) * 25;
  if (inTitle === tokens.length) s += 10;

  // Popular works (many editions) float up among near-equal matches; capped so it can't beat relevance.
  s += Math.min(Math.log2((doc.edition_count ?? 1) + 1), 8);
  return s;
}

export function rankDocs(docs: OLDoc[], query: string): OLDoc[] {
  return docs
    .map((d, i) => ({ d, i, s: score(d, query) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.d);
}
