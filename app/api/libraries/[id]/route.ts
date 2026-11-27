import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { libraryPath } from "@/lib/ids";
import { clearSession, hasSession } from "@/lib/session";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!(await hasSession(id))) return NextResponse.json({ error: "Not allowed." }, { status: 403 });

  const body = await req.json().catch(() => null);
  const name = String(body?.name ?? "").trim().slice(0, 80);
  if (!name) return NextResponse.json({ error: "Give your library a name." }, { status: 400 });

  const { error } = await db().from("libraries").update({ name }).eq("id", id);
  if (error) return NextResponse.json({ error: "Couldn't rename." }, { status: 500 });
  return NextResponse.json({ name, path: libraryPath(name, id) });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!(await hasSession(id))) return NextResponse.json({ error: "Not allowed." }, { status: 403 });

  const { error } = await db().from("libraries").delete().eq("id", id);
  if (error) return NextResponse.json({ error: "Couldn't delete." }, { status: 500 });
  await clearSession(id);
  return NextResponse.json({ ok: true });
}
