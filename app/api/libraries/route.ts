import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { MIN_PHRASE_LENGTH, libraryPath, newLibraryId, normalizePhrase } from "@/lib/ids";
import { issueSession } from "@/lib/session";

export async function POST(req: Request) {
  const missing = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "SESSION_SECRET"].filter((k) => !process.env[k]);
  if (missing.length) {
    return NextResponse.json(
      { error: `Server setup incomplete: missing ${missing.join(", ")} in Vercel (then redeploy).` },
      { status: 500 },
    );
  }
  try {
    return await create(req);
  } catch (e) {
    console.error("create library failed", e);
    return NextResponse.json({ error: "Couldn't create the library. Check server logs." }, { status: 500 });
  }
}

async function create(req: Request) {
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
      console.error("insert failed", error);
      const hint = error.code === "42P01" || error.code === "PGRST205" ? " The database tables are missing: run supabase/schema.sql in Supabase." : ` (${error.code ?? "db error"}: ${error.message})`;
      return NextResponse.json({ error: `Couldn't create the library.${hint}` }, { status: 500 });
    }
  }
  return NextResponse.json({ error: "Couldn't create the library. Try again." }, { status: 500 });
}
