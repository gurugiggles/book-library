"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getRemembered, Remembered } from "@/lib/local";

export default function RememberedLibraries() {
  const [libs, setLibs] = useState<Remembered[]>([]);

  useEffect(() => {
    setLibs(getRemembered());
  }, []);

  if (libs.length === 0) return null;

  return (
    <div className="stack center" style={{ gap: 10 }}>
      {libs.map((l) => (
        <Link
          key={l.id}
          href={l.path}
          className="btn"
          style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }}
        >
          Open {l.name}
        </Link>
      ))}
    </div>
  );
}
