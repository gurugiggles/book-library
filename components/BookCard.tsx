import type { ReactNode } from "react";

export type BookView = {
  id: string;
  work_key: string;
  title: string;
  author: string;
  cover_url: string | null;
};

const COLORS = ["#1F6F78", "#2F5D50", "#8C3B2E", "#9A4A12", "#2E4A7D", "#6B4A8C"];

function colorFor(title: string): string {
  let h = 0;
  for (let i = 0; i < title.length; i++) h = (h * 31 + title.charCodeAt(i)) >>> 0;
  return COLORS[h % COLORS.length];
}

export function Cover({ book }: { book: BookView }) {
  if (book.cover_url) {
    return (
      <div className="cover has-img">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={book.cover_url} alt={`Cover of ${book.title}`} loading="lazy" decoding="async" />
      </div>
    );
  }
  return (
    <div className="cover" style={{ background: colorFor(book.title) }}>
      <span>{book.title}</span>
    </div>
  );
}

/** Every place a book appears shows its metadata: cover, title, author. */
export default function BookCard({ book, children }: { book: BookView; children?: ReactNode }) {
  return (
    <div className="book">
      <Cover book={book} />
      <p className="book-title">{book.title}</p>
      <p className="book-author">{book.author}</p>
      {children}
    </div>
  );
}
