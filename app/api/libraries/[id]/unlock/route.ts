import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { normalizePhrase } from "@/lib/ids";
import { issueSession } from "@/lib/session";

const MAX_FAILS = 5;
const LOCK_MINUTES = 15;

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const phrase = normalizePhrase(String(body?.phrase ?? ""));

  const { data: lib } = await db()
    .from("libraries")
    .select("id, name, phrase_hash, failed_attempts, locked_until")
    .eq("id", id)
    .maybeSingle();

  // Same answer for "no such library" and "wrong phrase" so nobody can probe for libraries.
  const wrong = NextResponse.json({ error: "That phrase doesn't open this door." }, { status: 401 });
  if (!lib) return wrong;

  if (lib.locked_until && new Date(lib.locked_until) > new Date()) {
    return NextResponse.json(
      { error: "Too many tries. Please wait a few minutes and try again." },
      { status: 429 },
    );
  }

  const ok = phrase.length > 0 && (await bcrypt.compare(phrase, lib.phrase_hash));
  if (!ok) {
    const fails = lib.failed_attempts + 1;
    const lock = fails >= MAX_FAILS;
    await db()
      .from("libraries")
      .update({
        failed_attempts: lock ? 0 : fails,
        locked_until: lock ? new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString() : null,
      })
      .eq("id", id);
    return wrong;
  }

  await db().from("libraries").update({ failed_attempts: 0, locked_until: null }).eq("id", id);
  await issueSession(id);
  return NextResponse.json({ ok: true, name: lib.name });
}
