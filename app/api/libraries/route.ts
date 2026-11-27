import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { MIN_PHRASE_LENGTH, libraryPath, newLibraryId, normalizePhrase } from "@/lib/ids";
import { issueSession } from "@/lib/session";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const name = String(body?.name ?? "").trim().slice(0, 80);
  const phrase = normalizePhrase(String(body?.phrase ?? ""));

  if (!name) return NextResponse.json({ error: "Give your library a name." }, { status: 400 });
  if (phrase.length < MIN_PHRASE_LENGTH) {
    return NextResponse.json(
      { error: `Your secret phrase needs at least ${MIN_PHRASE_LENGTH} characters.` },
      { status: 400 },
    );
  }

  const phrase_hash = await bcrypt.hash(phrase, 10);

  for (let attempt = 0; attempt < 5; attempt++) {
    const id = newLibraryId();
    const { error } = await db().from("libraries").insert({ id, name, phrase_hash });
    if (!error) {
      await issueSession(id);
      return NextResponse.json({ id, name, path: libraryPath(name, id) });
    }
    if (error.code !== "23505") {
      return NextResponse.json({ error: "Couldn't create the library. Try again." }, { status: 500 });
    }
  }
  return NextResponse.json({ error: "Couldn't create the library. Try again." }, { status: 500 });
}
