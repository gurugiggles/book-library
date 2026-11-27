"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { idFromLink, libraryPath } from "@/lib/slug";
import { remember } from "@/lib/local";

export default function FindLibrary() {
  const router = useRouter();
  const [link, setLink] = useState("");
  const [phrase, setPhrase] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function open() {
    setError("");
    const id = idFromLink(link);
    if (!id) {
      setError("Paste your library link first.");
      return;
    }
    setBusy(true);
    const res = await fetch(`/api/libraries/${encodeURIComponent(id)}/unlock`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phrase }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error ?? "Something went wrong. Try again.");
      return;
    }
    const path = libraryPath(json.name, id);
    remember({ id, name: json.name, path });
    router.push(path);
  }

  return (
    <main className="wrap">
      <div className="stack">
        <h1 style={{ fontSize: 32 }}>Find my library</h1>
        <p className="muted">Paste your library link, then say the secret phrase to open the door.</p>
        <label htmlFor="link">Library link</label>
        <input id="link" className="inp" placeholder="yoursite.com/maras-library-k7x2m9" value={link} onChange={(e) => setLink(e.target.value)} />
        <label htmlFor="phrase">Secret phrase</label>
        <input id="phrase" className="inp" placeholder="not case sensitive" value={phrase} onChange={(e) => setPhrase(e.target.value)} />
        {error && <p className="err">{error}</p>}
        <div className="row">
          <button className="btn" disabled={busy || !phrase.trim()} onClick={open}>{busy ? "Opening..." : "Open the library"}</button>
          <a className="lnk" href="/">Back</a>
        </div>
      </div>
    </main>
  );
}
