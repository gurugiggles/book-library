"use client";

import { useState } from "react";

export default function ShareSheet({
  name,
  path,
  empty,
  onClose,
}: {
  name: string;
  path: string;
  empty: boolean;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}${path}`;
  const message = `Hi! Here's ${name}: the books we already have, so you can skip duplicates when you shop for a gift. No sign-in needed, just open it and browse: ${link}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
    } catch {
      /* clipboard blocked: the message is selectable below */
    }
  }

  return (
    <div className="card stack" style={{ borderColor: "var(--accent)", borderWidth: 2 }}>
      <h2 style={{ fontSize: 22 }}>Share {name}</h2>
      {empty && (
        <div className="warn">
          Heads up: your library is empty. People who open the link will see an empty shelf. You can add books first, or share anyway.
        </div>
      )}
      <p className="muted" style={{ fontSize: 12, fontWeight: 600 }}>THIS IS WHAT GETS COPIED</p>
      <div style={{ background: "var(--ground)", borderRadius: 12, padding: "12px 14px", userSelect: "all" }}>{message}</div>
      <div className="row">
        <button className="btn" onClick={copy}>{copied ? "Copied. Paste anywhere." : "Copy link and message"}</button>
        <button className="lnk" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
