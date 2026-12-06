import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db, Book } from "@/lib/db";
import { idFromParam, libraryPath } from "@/lib/slug";
import { hasSession } from "@/lib/session";
import LibraryView from "@/components/LibraryView";
import Closed from "@/components/Closed";

export const dynamic = "force-dynamic";

// Library pages are for people with the link, not for search engines.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function LibraryPage({
  params,
  searchParams,
}: {
  params: Promise<{ lib: string }>;
  searchParams: Promise<{ add?: string }>;
}) {
  const { lib } = await params;
  const { add } = await searchParams;
  const id = idFromParam(lib);

  const { data: library } = await db().from("libraries").select("*").eq("id", id).maybeSingle();
  if (!library) return <Closed />;

  // Renaming changes the readable part of the link; old links keep working and tidy up here.
  const canonical = libraryPath(library.name, library.id);
  if (decodeURIComponent(`/${lib}`) !== canonical) {
    redirect(add ? `${canonical}?add=1` : canonical);
  }

  const { data: books } = await db()
    .from("books")
    .select("id, library_id, work_key, title, author, cover_url, position")
    .eq("library_id", id)
    .order("position", { ascending: true });

  const owner = await hasSession(id);

  return (
    <LibraryView
      id={library.id}
      initialName={library.name}
      initialUpdatedAt={library.updated_at ?? library.created_at}
      initialBooks={((books ?? []) as Book[]).map((b) => ({
        id: b.id,
        work_key: b.work_key,
        title: b.title,
        author: b.author,
        cover_url: b.cover_url,
      }))}
      owner={owner}
      startAdding={add === "1"}
    />
  );
}
