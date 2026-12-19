import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pin, RefreshCw } from 'lucide-react';
import {
  createNote,
  deleteNote,
  fetchNotes,
  getClientId,
  subscribeToNotes,
  updateNote,
} from './api';
import { sortNotes } from './constants';
import { downloadNotesAsMarkdown, exportNotesAsPdf } from './utils/exportNotes';
import Header from './components/Header';
import TagFilterBar from './components/TagFilterBar';
import NoteCard from './components/NoteCard';
import NoteModal from './components/NoteModal';
import ConfirmDialog from './components/ConfirmDialog';
import EmptyState from './components/EmptyState';
import ToastStack from './components/ToastStack';
import PrintSheet from './components/PrintSheet';

export default function App() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [syncStatus, setSyncStatus] = useState('connecting');

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTag, setActiveTag] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [noteToDelete, setNoteToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [toasts, setToasts] = useState([]);
  const toastCounter = useRef(0);

  const pushToast = useCallback((message, tone = 'info') => {
    toastCounter.current += 1;
    const id = toastCounter.current;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const loadAllNotes = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await fetchNotes();
      setNotes(sortNotes(Array.isArray(data) ? data : []));
    } catch (err) {
      setLoadError(err.message || 'Unable to connect to the NoteNest server.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial fetch + live SSE subscription
  useEffect(() => {
    loadAllNotes();

    const myClientId = getClientId();
    const unsubscribe = subscribeToNotes({
      onStatus: setSyncStatus,
      onCreated: (note, clientId) => {
        setNotes((prev) => {
          const exists = prev.some((n) => n.id === note.id);
          return sortNotes(exists ? prev.map((n) => (n.id === note.id ? note : n)) : [note, ...prev]);
        });
        if (clientId && clientId !== myClientId) {
          pushToast(`Synced new note: “${note.title}”`, 'sync');
        }
      },
      onUpdated: (note, clientId) => {
        setNotes((prev) => {
          const exists = prev.some((n) => n.id === note.id);
          return sortNotes(exists ? prev.map((n) => (n.id === note.id ? note : n)) : [note, ...prev]);
        });
        if (clientId && clientId !== myClientId) {
          pushToast(`Synced update: “${note.title}”`, 'sync');
        }
      },
      onDeleted: (id, title, clientId) => {
        setNotes((prev) => prev.filter((n) => n.id !== id));
        if (clientId && clientId !== myClientId) {
          pushToast(title ? `Deleted elsewhere: “${title}”` : 'A note was deleted in another tab', 'sync');
        }
      },
    });

    return unsubscribe;
  }, [loadAllNotes, pushToast]);

  // Aggregate unique tags with counts
  const availableTags = useMemo(() => {
    const counts = new Map();
    for (const note of notes) {
      if (!Array.isArray(note.tags)) continue;
      for (const tag of note.tags) {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [notes]);

  // Ensure activeTag resets cleanly if last note with that tag is removed
  useEffect(() => {
    if (activeTag && !availableTags.some((t) => t.name === activeTag)) {
      setActiveTag('');
    }
  }, [activeTag, availableTags]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter((note) => {
      if (activeTag) {
        if (!Array.isArray(note.tags) || !note.tags.includes(activeTag)) return false;
      }
      if (q) {
        const inTitle = (note.title || '').toLowerCase().includes(q);
        const inContent = (note.content || '').toLowerCase().includes(q);
        const inTags = Array.isArray(note.tags) && note.tags.some((t) => t.toLowerCase().includes(q));
        return inTitle || inContent || inTags;
      }
      return true;
    });
  }, [notes, activeTag, searchQuery]);

  const pinnedNotes = useMemo(() => filteredNotes.filter((n) => n.pinned), [filteredNotes]);
  const otherNotes = useMemo(() => filteredNotes.filter((n) => !n.pinned), [filteredNotes]);
  const hasFilters = Boolean(activeTag || searchQuery.trim());

  const openCreateModal = () => {
    setEditingNote(null);
    setModalOpen(true);
  };

  const openEditModal = (note) => {
    setEditingNote(note);
    setModalOpen(true);
  };

  const handleSaveNote = async (payload) => {
    if (editingNote?.id) {
      const updated = await updateNote(editingNote.id, payload);
      setNotes((prev) => sortNotes(prev.map((n) => (n.id === updated.id ? updated : n))));
      pushToast(`Saved “${updated.title}”`, 'success');
    } else {
      const created = await createNote(payload);
      setNotes((prev) => {
        const exists = prev.some((n) => n.id === created.id);
        return sortNotes(exists ? prev : [created, ...prev]);
      });
      pushToast(`Created “${created.title}”`, 'success');
    }
  };

  const handleTogglePin = async (note) => {
    const nextPinned = !note.pinned;
    // Optimistic update for snappy UI
    setNotes((prev) =>
      sortNotes(prev.map((n) => (n.id === note.id ? { ...n, pinned: nextPinned } : n)))
    );
    try {
      const updated = await updateNote(note.id, { pinned: nextPinned });
      setNotes((prev) => sortNotes(prev.map((n) => (n.id === updated.id ? updated : n))));
    } catch (err) {
      // Revert if server failed
      setNotes((prev) =>
        sortNotes(prev.map((n) => (n.id === note.id ? { ...n, pinned: note.pinned } : n)))
      );
      pushToast(err.message || 'Could not update pin state.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!noteToDelete) return;
    setDeleting(true);
    try {
      await deleteNote(noteToDelete.id);
      setNotes((prev) => prev.filter((n) => n.id !== noteToDelete.id));
      pushToast(`Deleted “${noteToDelete.title}”`, 'info');
      setNoteToDelete(null);
    } catch (err) {
      pushToast(err.message || 'Could not delete note.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleExportMd = () => {
    downloadNotesAsMarkdown(filteredNotes);
    pushToast(`Exported ${filteredNotes.length} ${filteredNotes.length === 1 ? 'note' : 'notes'} to Markdown`, 'success');
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setActiveTag('');
  };

  return (
    <div className="app-shell">
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        syncStatus={syncStatus}
        totalNotes={filteredNotes.length}
        onNewNote={openCreateModal}
        onExportMd={handleExportMd}
        onExportPdf={exportNotesAsPdf}
      />

      <main className="main-content no-print">
        <TagFilterBar
          tags={availableTags}
          activeTag={activeTag}
          onSelectTag={setActiveTag}
          totalCount={notes.length}
          filteredCount={filteredNotes.length}
          hasFilters={hasFilters}
          onClearFilters={handleClearFilters}
        />

        {loading ? (
          <div className="skeleton-grid" aria-label="Loading notes">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="skeleton-card" />
            ))}
          </div>
        ) : loadError ? (
          <div className="empty-state">
            <h2>Couldn’t load notes</h2>
            <p>{loadError}</p>
            <button type="button" className="btn btn-primary" onClick={loadAllNotes}>
              <RefreshCw size={15} aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : filteredNotes.length === 0 ? (
          <EmptyState
            hasFilters={hasFilters}
            onClearFilters={handleClearFilters}
            onNewNote={openCreateModal}
          />
        ) : (
          <>
            {pinnedNotes.length > 0 && (
              <section className="notes-section" aria-label="Pinned notes">
                <h2 className="section-heading">
                  <Pin size={14} fill="currentColor" aria-hidden="true" />
                  Pinned
                  <span className="section-count">{pinnedNotes.length}</span>
                </h2>
                <div className="masonry-grid">
                  {pinnedNotes.map((note) => (
                    <NoteCard
                      key={note.id}
                      note={note}
                      activeTag={activeTag}
                      onTagClick={setActiveTag}
                      onTogglePin={handleTogglePin}
                      onEdit={openEditModal}
                      onRequestDelete={setNoteToDelete}
                    />
                  ))}
                </div>
              </section>
            )}

            {otherNotes.length > 0 && (
              <section className="notes-section" aria-label="All other notes">
                {pinnedNotes.length > 0 && (
                  <h2 className="section-heading">
                    Notes
                    <span className="section-count">{otherNotes.length}</span>
                  </h2>
                )}
                <div className="masonry-grid">
                  {otherNotes.map((note) => (
                    <NoteCard
                      key={note.id}
                      note={note}
                      activeTag={activeTag}
                      onTagClick={setActiveTag}
                      onTogglePin={handleTogglePin}
                      onEdit={openEditModal}
                      onRequestDelete={setNoteToDelete}
                    />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <footer className="site-footer no-print">
        <div className="footer-inner">
          <div className="team-badges" aria-label="Team roles">
            <span className="avatar avatar-a" title="Asha — The Prompter">A</span>
            <span className="avatar avatar-r" title="Ravi — The Reviewer">R</span>
            <span className="avatar avatar-g" title="AI — Writes the code">G</span>
            <span className="team-caption">Two Minds, One AI · NoteNest</span>
          </div>
          <span className="footer-hint">Open two tabs to watch live sync · Press / to search</span>
        </div>
      </footer>

      <PrintSheet notes={filteredNotes} />

      <NoteModal
        isOpen={modalOpen}
        initialNote={editingNote}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveNote}
      />

      <ConfirmDialog
        note={noteToDelete}
        onCancel={() => setNoteToDelete(null)}
        onConfirm={handleConfirmDelete}
        deleting={deleting}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
