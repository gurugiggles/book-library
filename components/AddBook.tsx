"use client";

import { useEffect, useRef, useState } from "react";
import { BookView, Cover } from "./BookCard";
import SearchInput from "./SearchInput";

type Result = { work_key: string; title: string; author: string; cover_url: string | null };

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

export default function AddBook({
  libraryId,
  owned,
  onAdded,
  onClose,
}: {
  libraryId: string;
  owned: BookView[];
  onAdded: (book: BookView) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");
  const [manual, setManual] = useState(false);
  const [mTitle, setMTitle] = useState("");
  const [mAuthor, setMAuthor] = useState("");
  const [busyKey, setBusyKey] = useState("");
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  function notify(text: string) {
    clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), text });
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  }

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setResults([]);
      setSearched(false);
      return;
    }
    setSearching(true);
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Search failed");
        setResults(json.results ?? []);
        setError("");
      } catch (e) {
        if (ctrl.signal.aborted) return; // a newer search replaced this one
        setResults([]);
        setError(e instanceof Error ? e.message : "Search failed");
      } finally {
        if (!ctrl.signal.aborted) {
          setSearching(false);
          setSearched(true);
        }
      }
    }, 300);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  const isOwned = (r: { work_key: string; title: string; author: string }) =>
    owned.some((b) => b.work_key === r.work_key || (norm(b.title) === norm(r.title) && norm(b.author) === norm(r.author)));

  async function add(r: { work_key?: string; title: string; author: string; cover_url?: string | null }) {
    const key = r.work_key ?? "manual";
    setBusyKey(key);
    setError("");
    const res = await fetch(`/api/libraries/${encodeURIComponent(libraryId)}/books`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(r),
    });
    const json = await res.json().catch(() => ({}));
    setBusyKey("");
    if (!res.ok) {
      setError(json.error ?? "Couldn't add the book.");
      return;
    }
    onAdded(json.book as BookView);
    notify(`Added “${(json.book as BookView).title}”`);
    if (r.work_key === undefined) {
      setMTitle("");
      setMAuthor("");
      setManual(false);
    } else {
      // Ready for the next book: clear the search and put the cursor back.
      setQ("");
      setResults([]);
      setSearched(false);
      setTimeout(() => document.getElementById("bq")?.focus(), 0);
    }
  }

  return (
    <div className="card stack" style={{ borderColor: "var(--accent)", borderWidth: 2 }}>
      <div aria-live="polite" role="status">
        {toast && (
          <div key={toast.id} className="toast">
            <span aria-hidden>✓</span> {toast.text}
          </div>
        )}
      </div>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h2 style={{ fontSize: 24 }}>Add a book</h2>
        <button className="lnk" onClick={onClose}>Done</button>
      </div>

      {!manual && (
        <>
          <label htmlFor="bq">Search by title or author</label>
          <SearchInput id="bq" placeholder="Try goodnight moon, or eric carle" value={q} onChange={setQ} />
          {searching && <p className="muted">Searching...</p>}
          {error && <p className="err">{error}</p>}

          <div className="stack" style={{ gap: 10 }}>
            {results.map((r) => {
              const have = isOwned(r);
              return (
                <div key={r.work_key} className="card row" style={{ flexWrap: "nowrap", gap: 12, padding: 10 }}>
                  <div style={{ width: 48, flex: "none" }}>
                    <Cover book={{ id: r.work_key, work_key: r.work_key, title: r.title, author: r.author, cover_url: r.cover_url }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p className="book-title" style={{ fontSize: 15 }}>{r.title}</p>
                    <p className="book-author">{r.author}</p>
                  </div>
                  {have ? (
                    <span className="muted" style={{ fontWeight: 600, fontSize: 13 }}>On your shelf</span>
                  ) : (
                    <button className="btn" style={{ padding: "8px 16px" }} disabled={busyKey === r.work_key} onClick={() => add(r)}>
                      Add
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {searched && !searching && results.length === 0 && !error && (
            <div className="card">
              <p style={{ fontWeight: 600 }}>We couldn&apos;t find that one.</p>
              <p className="muted" style={{ fontSize: 14 }}>Check the spelling, or add it yourself in a few seconds.</p>
            </div>
          )}

          <div><button className="btn2" onClick={() => setManual(true)}>Add it by hand</button></div>
        </>
      )}

      {manual && (
        <>
          <label htmlFor="mt">Title</label>
          <input id="mt" className="inp" value={mTitle} onChange={(e) => setMTitle(e.target.value)} />
          <label htmlFor="ma">Author</label>
          <input id="ma" className="inp" value={mAuthor} onChange={(e) => setMAuthor(e.target.value)} />
          <p className="muted" style={{ fontSize: 13 }}>Cover photos for hand-added books are coming. For now they get a colored cover.</p>
          {error && <p className="err">{error}</p>}
          <div className="row">
            <button className="btn" disabled={!mTitle.trim() || !mAuthor.trim() || busyKey === "manual"} onClick={() => add({ title: mTitle, author: mAuthor })}>
              Add to my library
            </button>
            <button className="lnk" onClick={() => setManual(false)}>Back to search</button>
          </div>
        </>
      )}
    </div>
  );
}
