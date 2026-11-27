"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MIN_PHRASE_LENGTH, slugify, suggestPhrase } from "@/lib/slug";
import { remember } from "@/lib/local";

type Step = "name" | "phrase" | "saved";

export default function CreateLibrary() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("name");
  const [name, setName] = useState("");
  const [phrase, setPhrase] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<{ path: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const previewLink = `${origin}/${slugify(name || "library")}-xxxxxx`;

  async function create() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/libraries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phrase }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error ?? "Something went wrong. Try again.");
      return;
    }
    remember({ id: json.id, name: json.name, path: json.path });
    setCreated({ path: json.path });
    setStep("saved");
  }

  async function copyBoth() {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(`Library link: ${origin}${created.path}\nSecret phrase: ${phrase.trim()}`);
      setCopied(true);
    } catch {
      /* clipboard blocked */
    }
  }

  return (
    <main className="wrap">
      {step === "name" && (
        <div className="stack">
          <p className="muted" style={{ fontWeight: 600 }}>Step 1 of 2</p>
          <h1 style={{ fontSize: 32 }}>What should we call your library?</h1>
          <p className="muted">Name it for the whole family, like Mara &amp; Sara&apos;s Library.</p>
          <label htmlFor="name">Library name</label>
          <input id="name" className="inp" placeholder="Mara's Library" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
          <p className="muted" style={{ fontSize: 13, wordBreak: "break-all" }}>Your link will look like: {previewLink}</p>
          <div className="row">
            <button className="btn" disabled={!name.trim()} onClick={() => setStep("phrase")}>Next</button>
            <a className="lnk" href="/">Back</a>
          </div>
        </div>
      )}

      {step === "phrase" && (
        <div className="stack">
          <p className="muted" style={{ fontWeight: 600 }}>Step 2 of 2</p>
          <h1 style={{ fontSize: 32 }}>Choose a secret phrase</h1>
          <p className="muted">
            It opens the door to edit your library. Pick a favorite line or something silly. Anyone with your link can look,
            only the phrase lets them change things.
          </p>
          <label htmlFor="phrase">Secret phrase</label>
          <input
            id="phrase"
            className="inp"
            placeholder={`${MIN_PHRASE_LENGTH}+ characters, not case sensitive`}
            value={phrase}
            onChange={(e) => setPhrase(e.target.value)}
          />
          <div><button className="btnx" onClick={() => setPhrase(suggestPhrase())}>Make one up for me</button></div>
          <div className="warn">
            <b>Heads up:</b> there&apos;s no recovery. Lose this phrase and you lose the ability to edit. Save it somewhere safe.
          </div>
          {error && <p className="err">{error}</p>}
          <div className="row">
            <button className="btn" disabled={busy || phrase.trim().length < MIN_PHRASE_LENGTH} onClick={create}>
              {busy ? "Creating..." : "Create my library"}
            </button>
            <button className="lnk" onClick={() => setStep("name")}>Back</button>
          </div>
        </div>
      )}

      {step === "saved" && created && (
        <div className="stack">
          <h1 style={{ fontSize: 32 }}>{name.trim()} is open.</h1>
          <p className="muted">Bookmark the link and keep the phrase safe. This browser remembers you, another device will need both.</p>
          <div className="card stack" style={{ gap: 12 }}>
            <div>
              <p className="muted" style={{ fontSize: 12, fontWeight: 600 }}>YOUR LINK</p>
              <p style={{ wordBreak: "break-all" }}>{origin}{created.path}</p>
            </div>
            <div>
              <p className="muted" style={{ fontSize: 12, fontWeight: 600 }}>YOUR SECRET PHRASE</p>
              <p>{phrase.trim()}</p>
            </div>
            <div><button className="btnx" onClick={copyBoth}>{copied ? "Copied" : "Copy both"}</button></div>
          </div>
          <div><button className="btn" onClick={() => router.push(`${created.path}?add=1`)}>Add your first book</button></div>
        </div>
      )}
    </main>
  );
}
