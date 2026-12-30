"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import BookCard, { BookView } from "./BookCard";
import SearchInput from "./SearchInput";
import AddBook from "./AddBook";
import ShareSheet from "./ShareSheet";
import UnlockBox from "./UnlockBox";
import Closed from "./Closed";
import { forget, remember } from "@/lib/local";
import { libraryPath } from "@/lib/slug";

function SortableBook({ book, onRemove }: { book: BookView; onRemove: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: book.id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.6 : 1 }}
    >
      <BookCard book={book}>
        <div className="row" style={{ gap: 6 }}>
          <button className="btnx drag" aria-label={`Drag to move ${book.title}`} {...attributes} {...listeners}>
            Move
          </button>
          <button className="btnx" onClick={onRemove}>Remove</button>
        </div>
      </BookCard>
    </div>
  );
}

function Updated({ iso }: { iso: string }) {
  const label = new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  return (
    <time dateTime={iso} suppressHydrationWarning>
      Last updated {label}
    </time>
  );
}

export default function LibraryView({
  id,
  initialName,
  initialUpdatedAt,
  initialBooks,
  owner,
  startAdding,
}: {
  id: string;
  initialName: string;
  initialUpdatedAt: string;
  initialBooks: BookView[];
  owner: boolean;
  startAdding: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [books, setBooks] = useState<BookView[]>(initialBooks);
  const [updatedAt, setUpdatedAt] = useState(initialUpdatedAt);
  const [preview, setPreview] = useState(false);
  const [welcome, setWelcome] = useState(false);
  const [query, setQuery] = useState("");
  const [author, setAuthor] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(startAdding && owner);
  const [renaming, setRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState(initialName);
  const [confirmDel, setConfirmDel] = useState(false);
  const [closed, setClosed] = useState(false);
  const [error, setError] = useState("");

  const path = libraryPath(name, id);
  const viewerMode = !owner || preview;
  const seenKey = `seen_${id}`;

  useEffect(() => {
    if (owner) remember({ id, name, path });
  }, [owner, id, name, path]);

  useEffect(() => {
    if (!viewerMode) return;
    try {
      if (!window.localStorage.getItem(seenKey) || preview) setWelcome(true);
    } catch {
      setWelcome(true);
    }
  }, [viewerMode, preview, seenKey]);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const authors = useMemo(() => Array.from(new Set(books.map((b) => b.author))), [books]);
  const q = query.trim().toLowerCase();
  const visible = books.filter(
    (b) => (!author || b.author === author) && (!q || `${b.title} ${b.author}`.toLowerCase().includes(q)),
  );

  async function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = books.findIndex((b) => b.id === active.id);
    const to = books.findIndex((b) => b.id === over.id);
    const before = books;
    const next = arrayMove(books, from, to);
    setBooks(next);
    const res = await fetch(`/api/libraries/${encodeURIComponent(id)}/books`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order: next.map((b) => b.id) }),
    });
    if (!res.ok) {
      setBooks(before);
      setError("Couldn't save the new order. Try again.");
    }
  }

  async function removeBook(book: BookView) {
    const before = books;
    setBooks(books.filter((b) => b.id !== book.id));
    const res = await fetch(`/api/libraries/${encodeURIComponent(id)}/books?bookId=${encodeURIComponent(book.id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      setBooks(before);
      setError("Couldn't remove that book. Try again.");
    } else {
      setUpdatedAt(new Date().toISOString());
    }
  }

  async function saveName() {
    const res = await fetch(`/api/libraries/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: nameDraft }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error ?? "Couldn't rename.");
      return;
    }
    setName(json.name);
    setRenaming(false);
    window.history.replaceState(null, "", json.path);
  }

  async function deleteLibrary() {
    const res = await fetch(`/api/libraries/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!res.ok) {
      setError("Couldn't delete the library. Try again.");
      return;
    }
    forget(id);
    setClosed(true);
  }

  function startBrowsing() {
    try {
      window.localStorage.setItem(seenKey, "1");
    } catch {
      /* ignore */
    }
    setWelcome(false);
  }

  if (closed) return <Closed />;

  // Viewer welcome
  if (viewerMode && welcome) {
    return (
      <main className="wrap">
        <div className="stack" style={{ gap: 18, paddingTop: 12 }}>
          {preview && (
            <div className="warn row" style={{ justifyContent: "space-between" }}>
              <span>Previewing as a visitor</span>
              <button className="btnx" onClick={() => { setPreview(false); setWelcome(false); }}>Back to editing</button>
            </div>
          )}
          <p className="muted" style={{ fontWeight: 600, letterSpacing: "0.04em", fontSize: 13 }}>YOU&apos;RE INVITED TO</p>
          <h1 style={{ fontSize: 40 }}>{name}</h1>
          <p style={{ fontSize: 18 }}>
            These are the books already on the shelf. Take a look before you shop, so your gift is a book that hasn&apos;t been opened yet.
          </p>
          <div className="card stack" style={{ gap: 10 }}>
            <p><b>1.</b> Scroll the shelf, or search for a title.</p>
            <p><b>2.</b> If you see it, they have it already.</p>
            <p><b>3.</b> Not there? That&apos;s a great pick.</p>
          </div>
          <div><button className="btn" onClick={startBrowsing}>Start browsing</button></div>
          <div style={{ height: 12, background: "var(--wood)", borderRadius: 4 }} />
        </div>
      </main>
    );
  }

  // Viewer (read-only)
  if (viewerMode) {
    return (
      <main className="wrap">
        <div className="stack">
          {preview && (
            <div className="warn row" style={{ justifyContent: "space-between" }}>
              <span>Previewing as a visitor</span>
              <button className="btnx" onClick={() => setPreview(false)}>Back to editing</button>
            </div>
          )}
          <div>
            <h1 style={{ fontSize: 36 }}>{name}</h1>
            <p className="muted" style={{ fontSize: 14, marginTop: 4 }}>
              {books.length === 1 ? "1 book on the shelves" : `${books.length} books on the shelves`} · <Updated iso={updatedAt} />
            </p>
          </div>

          {books.length > 0 && (
            <>
              <div className="stack" style={{ gap: 8 }}>
                <label htmlFor="vq">Do they have it?</label>
                <SearchInput id="vq" placeholder="Search by title or author" value={query} onChange={setQuery} />
              </div>
              {authors.length > 1 && (
                <div className="chips" aria-label="Filter by author">
                  <button className={`chip ${author === "" ? "on" : ""}`} onClick={() => setAuthor("")}>All</button>
                  {authors.map((a) => (
                    <button key={a} className={`chip ${author === a ? "on" : ""}`} onClick={() => setAuthor(a)}>{a}</button>
                  ))}
                </div>
              )}
            </>
          )}

          {books.length === 0 && (
            <div className="stack center" style={{ padding: "28px 0", gap: 10 }}>
              <h2 style={{ fontSize: 26 }}>This shelf is just getting started.</h2>
              <p className="muted">No books have been added yet. Check back soon, the family is still filling it up.</p>
              <div style={{ height: 12, width: "100%", background: "var(--wood)", borderRadius: 4, marginTop: 12 }} />
            </div>
          )}

          {books.length > 0 && visible.length === 0 && (
            <div className="card stack center" style={{ borderColor: "var(--accent)", borderStyle: "dashed", borderWidth: 2, padding: 20 }}>
              <h2 style={{ fontSize: 26 }}>Not on the shelf yet!</h2>
              <p>That could be the perfect gift. It would be a great addition to {name}.</p>
            </div>
          )}

          {visible.length > 0 && (
            <div className="shelf">
              {visible.map((b) => <BookCard key={b.id} book={b} />)}
            </div>
          )}

          <div className="stack" style={{ background: "var(--accent)", borderRadius: 16, padding: 18, gap: 10, marginTop: 8 }}>
            <h2 style={{ fontSize: 22, color: "#fff" }}>Have a little reader of your own?</h2>
            <p style={{ color: "#e8f0ec", fontSize: 14 }}>Start a library like this one in a minute. No sign-in.</p>
            <div>
              <Link href="/create" className="btn" style={{ background: "#fff", color: "var(--accent)", textDecoration: "none", display: "inline-flex", alignItems: "center" }}>
                Make my library
              </Link>
            </div>
          </div>

          {!owner && <UnlockBox libraryId={id} />}
        </div>
      </main>
    );
  }

  // Parent (manage)
  return (
    <main className="wrap">
      <div className="stack" style={{ gap: 18 }}>
        <div className="stack" style={{ gap: 4 }}>
          {renaming ? (
            <div className="stack" style={{ gap: 8 }}>
              <input className="inp" aria-label="Library name" value={nameDraft} maxLength={80} onChange={(e) => setNameDraft(e.target.value)} />
              <div className="row">
                <button className="btn" disabled={!nameDraft.trim()} onClick={saveName}>Save name</button>
                <button className="lnk" onClick={() => { setRenaming(false); setNameDraft(name); }}>Cancel</button>
              </div>
            </div>
          ) : (
            <h1 style={{ fontSize: 40 }}>{name}</h1>
          )}
          <p className="muted">
            {books.length === 1 ? "1 book on the shelves" : `${books.length} books on the shelves`} · <Updated iso={updatedAt} />
          </p>
        </div>

        <div className="row" style={{ gap: 8 }}>
          <button className="btn" onClick={() => { setAddOpen(true); setShareOpen(false); }}>Add a book</button>
          <button className="btn2" onClick={() => { setShareOpen(true); setAddOpen(false); }}>Share</button>
          <button className="btnx" onClick={() => { setRenaming(true); setNameDraft(name); }}>Rename</button>
          <button className="btnx" onClick={() => { setPreview(true); setShareOpen(false); setAddOpen(false); }}>Preview as visitor</button>
        </div>

        {error && <p className="err" role="alert">{error}</p>}

        {shareOpen && <ShareSheet name={name} path={path} empty={books.length === 0} onClose={() => setShareOpen(false)} />}

        {addOpen && (
          <AddBook
            libraryId={id}
            owned={books}
            onAdded={(b) => { setBooks((cur) => [...cur, b]); setUpdatedAt(new Date().toISOString()); }}
            onClose={() => { setAddOpen(false); router.refresh(); }}
          />
        )}

        {books.length === 0 && (
          <div className="stack center" style={{ padding: "28px 0", gap: 10 }}>
            <h2 style={{ fontSize: 26 }}>The shelves are waiting.</h2>
            <p className="muted">Add your first book to get started.</p>
            <div style={{ height: 12, width: "100%", background: "var(--wood)", borderRadius: 4, marginTop: 12 }} />
          </div>
        )}

        {books.length > 0 && (
          <>
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
              <SortableContext items={books.map((b) => b.id)} strategy={rectSortingStrategy}>
                <div className="shelf">
                  {books.map((b) => <SortableBook key={b.id} book={b} onRemove={() => removeBook(b)} />)}
                </div>
              </SortableContext>
            </DndContext>
            <p className="muted" style={{ fontSize: 13 }}>Press and hold &ldquo;Move&rdquo;, then drag a book to a new spot.</p>
          </>
        )}

        {!confirmDel ? (
          <div><button className="lnk" style={{ color: "var(--danger)" }} onClick={() => setConfirmDel(true)}>Delete this library</button></div>
        ) : (
          <div className="card stack" style={{ borderColor: "var(--danger)", borderWidth: 2 }}>
            <p style={{ fontWeight: 600 }}>Delete {name}?</p>
            <p className="muted" style={{ fontSize: 14 }}>
              This deletes the library and all {books.length} {books.length === 1 ? "book" : "books"} right away and can&apos;t be undone.
              Anyone with your link will see that the library has closed.
            </p>
            <div className="row">
              <button className="btn btn-danger" onClick={deleteLibrary}>Yes, delete it</button>
              <button className="btn2" onClick={() => setConfirmDel(false)}>Keep it</button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
