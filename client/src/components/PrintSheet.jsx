import { formatShortDate, getColourMeta, sortNotes } from '../constants';
import SafeMarkdown from './SafeMarkdown';

export default function PrintSheet({ notes }) {
  const sorted = sortNotes(notes);
  const printedOn = new Date().toLocaleString();

  return (
    <section className="print-only print-sheet" aria-hidden="true">
      <header className="print-header">
        <div>
          <h1>NoteNest</h1>
          <p>AI-Assisted Software Development Lab · Program 08</p>
        </div>
        <div className="print-meta">
          <span>{sorted.length} {sorted.length === 1 ? 'note' : 'notes'}</span>
          <span>Exported {printedOn}</span>
        </div>
      </header>

      <div className="print-grid">
        {sorted.map((note) => {
          const palette = getColourMeta(note.colour);
          return (
            <article
              key={note.id}
              className="print-card"
              style={{ borderLeftColor: palette.accent, backgroundColor: palette.bg }}
            >
              <div className="print-card-top">
                <h2>
                  {note.pinned ? 'PINNED · ' : ''}
                  {note.title}
                </h2>
                <time>{formatShortDate(note.createdAt)}</time>
              </div>
              <SafeMarkdown content={note.content} />
              {note.tags?.length > 0 && (
                <div className="print-tags">
                  {note.tags.map((tag) => (
                    <span key={tag}>#{tag}</span>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
