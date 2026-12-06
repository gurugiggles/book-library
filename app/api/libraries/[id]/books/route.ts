import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { db, touchLibrary } from "@/lib/db";
import { hasSession } from "@/lib/session";

type Ctx = { params: Promise<{ id: string }> };

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!(await hasSession(id))) return NextResponse.json({ error: "Not allowed." }, { status: 403 });

  const body = await req.json().catch(() => null);
  const title = String(body?.title ?? "").trim().slice(0, 300);
  const author = String(body?.author ?? "").trim().slice(0, 200);
  const coverRaw = body?.cover_url ? String(body.cover_url) : null;
  const cover_url = coverRaw && coverRaw.startsWith("https://covers.openlibrary.org/") ? coverRaw : null;
  const work_key = String(body?.work_key ?? "").trim().slice(0, 100) || `manual:${randomUUID()}`;

  if (!title || !author) {
    return NextResponse.json({ error: "A book needs a title and an author." }, { status: 400 });
  }

  // One entry per book: block the same work, or the same title and author.
  const { data: existing } = await db()
    .from("books")
    .select("work_key, title, author, position")
    .eq("library_id", id);
  const rows = existing ?? [];
  const dupe = rows.some(
    (b) => b.work_key === work_key || (norm(b.title) === norm(title) && norm(b.author) === norm(author)),
  );
  if (dupe) {
    return NextResponse.json({ error: "Already on your shelf." }, { status: 409 });
  }

  const position = rows.reduce((m, b) => Math.max(m, b.position), -1) + 1;
  const { data, error } = await db()
    .from("books")
    .insert({ library_id: id, work_key, title, author, cover_url, position })
    .select()
    .single();
  if (error) return NextResponse.json({ error: "Couldn't add the book." }, { status: 500 });
  await touchLibrary(id);
  return NextResponse.json({ book: data });
}

export async function DELETE(req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!(await hasSession(id))) return NextResponse.json({ error: "Not allowed." }, { status: 403 });

  const bookId = new URL(req.url).searchParams.get("bookId");
  if (!bookId) return NextResponse.json({ error: "Missing book." }, { status: 400 });

  const { error } = await db().from("books").delete().eq("id", bookId).eq("library_id", id);
  if (error) return NextResponse.json({ error: "Couldn't remove the book." }, { status: 500 });
  await touchLibrary(id);
  return NextResponse.json({ ok: true });
}

/** Save a new order: body { order: [bookId, ...] } */
export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!(await hasSession(id))) return NextResponse.json({ error: "Not allowed." }, { status: 403 });

  const body = await req.json().catch(() => null);
  const order: unknown = body?.order;
  if (!Array.isArray(order) || order.some((x) => typeof x !== "string")) {
    return NextResponse.json({ error: "Bad order." }, { status: 400 });
  }

  const results = await Promise.all(
    (order as string[]).map((bookId, position) =>
      db().from("books").update({ position }).eq("id", bookId).eq("library_id", id),
    ),
  );
  if (results.some((r) => r.error)) {
    return NextResponse.json({ error: "Couldn't save the order." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
