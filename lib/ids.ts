import { randomBytes } from "crypto";

export * from "./slug";

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

/** Short random library ID, e.g. "k7x2m9". Server only. */
export function newLibraryId(length = 6): string {
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}
