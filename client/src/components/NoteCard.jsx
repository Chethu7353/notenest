import { Pin, Pencil, Trash2 } from 'lucide-react';
import { formatShortDate, getColourMeta } from '../constants';
import SafeMarkdown from './SafeMarkdown';

export default function NoteCard({ note, activeTag, onTagClick, onTogglePin, onEdit, onRequestDelete }) {
  const palette = getColourMeta(note.colour);

  return (
    <article
      className={`note-card ${note.pinned ? 'is-pinned' : ''}`}
      style={{
        '--card-bg': palette.bg,
        '--card-accent': palette.accent,
        '--card-border': palette.border,
        '--card-tint': palette.tint,
      }}
    >
      <div className="note-card-bar" aria-hidden="true" />

      <div className="note-card-body">
        <header className="note-card-header">
          <h3 className="note-card-title">{note.title}</h3>
          <button
            type="button"
            className={`icon-btn pin-btn ${note.pinned ? 'is-pinned' : ''}`}
            onClick={() => onTogglePin(note)}
            aria-label={note.pinned ? `Unpin "${note.title}"` : `Pin "${note.title}" to top`}
            title={note.pinned ? 'Unpin note' : 'Pin to top'}
          >
            <Pin size={15} fill={note.pinned ? 'currentColor' : 'none'} />
          </button>
        </header>

        <div className="note-card-content" onClick={() => onEdit(note)} role="button" tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onEdit(note);
            }
          }}
          aria-label={`Edit note "${note.title}"`}
        >
          <SafeMarkdown content={note.content} />
        </div>

        {Array.isArray(note.tags) && note.tags.length > 0 && (
          <div className="note-card-tags" aria-label="Note tags">
            {note.tags.map((tag) => (
              <button
                key={tag}
                type="button"
                className={`card-tag ${activeTag === tag ? 'is-active' : ''}`}
                onClick={() => onTagClick(activeTag === tag ? '' : tag)}
                title={`Filter by #${tag}`}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}

        <footer className="note-card-footer">
          <time className="note-date" dateTime={note.createdAt}>
            {formatShortDate(note.createdAt)}
          </time>

          <div className="note-card-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={() => onEdit(note)}
              aria-label={`Edit "${note.title}"`}
              title="Edit note"
            >
              <Pencil size={14} />
            </button>
            <button
              type="button"
              className="icon-btn danger-btn"
              onClick={() => onRequestDelete(note)}
              aria-label={`Delete "${note.title}"`}
              title="Delete note"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </footer>
      </div>
    </article>
  );
}
