"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function UnlockBox({ libraryId }: { libraryId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [phrase, setPhrase] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function unlock() {
    setBusy(true);
    setError("");
    const res = await fetch(`/api/libraries/${encodeURIComponent(libraryId)}/unlock`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phrase }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error ?? "Something went wrong.");
      return;
    }
    router.refresh();
  }

  if (!open) {
    return <button className="lnk" onClick={() => setOpen(true)}>Manage this library</button>;
  }

  return (
    <div className="card stack" style={{ maxWidth: 420 }}>
      <label htmlFor="unlock">Secret phrase</label>
      <input id="unlock" className="inp" placeholder="not case sensitive" value={phrase} onChange={(e) => setPhrase(e.target.value)} />
      {error && <p className="err">{error}</p>}
      <div className="row">
        <button className="btn" disabled={busy || !phrase.trim()} onClick={unlock}>{busy ? "Opening..." : "Open the door"}</button>
        <button className="lnk" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </div>
  );
}
