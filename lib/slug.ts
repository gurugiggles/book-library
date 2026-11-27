// Pure helpers, safe to import from client components.

export function slugify(name: string): string {
  const s = name
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return s || "library";
}

/** URL segment for a library: readable slug plus the random ID. */
export function libraryPath(name: string, id: string): string {
  return `/${slugify(name)}-${id}`;
}

/** The library is resolved by ID only; the slug part is cosmetic. */
export function idFromParam(param: string): string {
  const decoded = decodeURIComponent(param);
  const i = decoded.lastIndexOf("-");
  return i === -1 ? decoded : decoded.slice(i + 1);
}

/** Phrases are not case sensitive: trim, lowercase, collapse spaces. */
export function normalizePhrase(phrase: string): string {
  return phrase.trim().toLowerCase().replace(/\s+/g, " ");
}

export const MIN_PHRASE_LENGTH = 8;

/** Pull the library ID out of a pasted link or path. */
export function idFromLink(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  let path = trimmed;
  try {
    path = new URL(trimmed.includes("://") ? trimmed : `https://${trimmed}`).pathname;
  } catch {
    /* keep raw text */
  }
  const seg = path.split("/").filter(Boolean)[0];
  return seg ? idFromParam(seg) : null;
}

const PHRASE_A = ["purple", "golden", "sleepy", "brave", "tiny", "moonlit"];
const PHRASE_B = ["otter", "dragon", "lantern", "whale", "comet", "badger"];
const PHRASE_C = ["whispers", "adventures", "secrets", "stories", "sails", "dreams"];
const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)];

export function suggestPhrase(): string {
  return `${pick(PHRASE_A)} ${pick(PHRASE_B)} ${pick(PHRASE_C)}`;
}
