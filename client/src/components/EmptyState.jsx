import { Plus, SearchX, StickyNote } from 'lucide-react';

export default function EmptyState({ hasFilters, onClearFilters, onNewNote }) {
  if (hasFilters) {
    return (
      <div className="empty-state">
        <div className="empty-icon">
          <SearchX size={28} aria-hidden="true" />
        </div>
        <h2>No matching notes</h2>
        <p>Try a different search word or clear your active tag filter.</p>
        <button type="button" className="btn btn-secondary" onClick={onClearFilters}>
          Show all notes
        </button>
      </div>
    );
  }

  return (
    <div className="empty-state">
      <div className="empty-icon">
        <StickyNote size={28} aria-hidden="true" />
      </div>
      <h2>Your nest is empty</h2>
      <p>Create your first Markdown note and watch it sync live across every tab.</p>
      <button type="button" className="btn btn-primary" onClick={onNewNote}>
        <Plus size={16} aria-hidden="true" />
        Create first note
      </button>
    </div>
  );
}
