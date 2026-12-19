import { useEffect, useRef } from 'react';
import { FileDown, Printer, Plus, Search, X } from 'lucide-react';

export default function Header({
  searchQuery,
  onSearchChange,
  syncStatus,
  totalNotes,
  onNewNote,
  onExportMd,
  onExportPdf,
}) {
  const searchInputRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (
        event.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        !document.querySelector('dialog[open]')
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const syncLabel =
    syncStatus === 'live'
      ? 'Live sync'
      : syncStatus === 'reconnecting'
        ? 'Reconnecting'
        : 'Connecting';

  return (
    <header className="site-header no-print">
      <div className="header-inner">
        <div className="brand-group">
          <div className="brand-mark" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 64 64" fill="none">
              <path d="M14 10h36v32L38 54H14V10z" fill="#FAF6F2" />
              <path d="M38 42h12L38 54V42z" fill="#D8A23E" />
              <rect x="21" y="21" width="22" height="4" rx="2" fill="#4A1C31" />
              <rect x="21" y="30" width="16" height="4" rx="2" fill="#2F6E75" />
            </svg>
          </div>
          <div>
            <div className="brand-title-row">
              <h1 className="brand-title">NoteNest</h1>
              <span className={`sync-pill sync-${syncStatus}`} title="Real-time updates across all open tabs">
                <span className="sync-dot" aria-hidden="true" />
                {syncLabel}
              </span>
            </div>
            <p className="brand-subtitle">
              Program 08 · Asha, Ravi &amp; AI · {totalNotes} {totalNotes === 1 ? 'note' : 'notes'}
            </p>
          </div>
        </div>

        <div className="header-controls">
          <label className="search-field" aria-label="Search notes">
            <Search size={16} className="search-icon" aria-hidden="true" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search notes, tags...  (/)"
              autoComplete="off"
            />
            {searchQuery && (
              <button
                type="button"
                className="search-clear"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </label>

          <div className="header-actions">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onExportMd}
              disabled={totalNotes === 0}
              title="Download all visible notes as a Markdown (.md) file"
            >
              <FileDown size={16} aria-hidden="true" />
              <span>Export .md</span>
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onExportPdf}
              disabled={totalNotes === 0}
              title="Save or print notes as PDF"
            >
              <Printer size={16} aria-hidden="true" />
              <span>PDF</span>
            </button>
            <button type="button" className="btn btn-primary" onClick={onNewNote}>
              <Plus size={17} strokeWidth={2.4} aria-hidden="true" />
              <span>New note</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
