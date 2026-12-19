import { useEffect, useId, useRef, useState } from 'react';
import { Eye, PenLine, Pin, X, Bold, Heading2, List, CheckSquare, Code, Plus } from 'lucide-react';
import { NOTE_COLOURS, getColourMeta } from '../constants';
import SafeMarkdown from './SafeMarkdown';

const EMPTY_FORM = {
  title: '',
  content: '',
  tags: [],
  colour: 'cream',
  pinned: false,
};

export default function NoteModal({ isOpen, initialNote, onClose, onSave }) {
  const dialogRef = useRef(null);
  const titleInputRef = useRef(null);
  const contentRef = useRef(null);
  const titleId = useId();

  const [form, setForm] = useState(EMPTY_FORM);
  const [tagInput, setTagInput] = useState('');
  const [mode, setMode] = useState('edit'); // 'edit' | 'preview'
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isEditing = Boolean(initialNote?.id);

  // Sync form state whenever opened for create vs edit
  useEffect(() => {
    if (!isOpen) return;
    if (initialNote) {
      setForm({
        title: initialNote.title || '',
        content: initialNote.content || '',
        tags: Array.isArray(initialNote.tags) ? [...initialNote.tags] : [],
        colour: initialNote.colour || 'cream',
        pinned: Boolean(initialNote.pinned),
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setTagInput('');
    setMode('edit');
    setError('');
    setSubmitting(false);
  }, [isOpen, initialNote]);

  // Open/close native modal <dialog>
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
      setTimeout(() => titleInputRef.current?.focus(), 0);
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Fallback light-dismiss for browsers without <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const handleClick = (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) dialog.close();
    };

    dialog.addEventListener('click', handleClick);
    return () => dialog.removeEventListener('click', handleClick);
  }, []);

  const addTagsFromText = (raw) => {
    const parts = raw
      .split(',')
      .map((s) => s.trim().toLowerCase().replace(/^#+/, ''))
      .filter(Boolean);
    if (parts.length === 0) return;

    setForm((prev) => {
      const next = [...prev.tags];
      for (const part of parts) {
        if (part.length <= 32 && !next.includes(part) && next.length < 20) {
          next.push(part);
        }
      }
      return { ...prev, tags: next };
    });
    setTagInput('');
  };

  const handleTagKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      addTagsFromText(tagInput);
    } else if (event.key === 'Backspace' && !tagInput && form.tags.length > 0) {
      setForm((prev) => ({ ...prev, tags: prev.tags.slice(0, -1) }));
    }
  };

  const removeTag = (tagToRemove) => {
    setForm((prev) => ({ ...prev, tags: prev.tags.filter((t) => t !== tagToRemove) }));
  };

  const insertSnippet = (before, after = '', placeholder = '') => {
    const textarea = contentRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart ?? form.content.length;
    const end = textarea.selectionEnd ?? form.content.length;
    const selected = form.content.slice(start, end) || placeholder;
    const nextValue = form.content.slice(0, start) + before + selected + after + form.content.slice(end);
    setForm((prev) => ({ ...prev, content: nextValue }));
    requestAnimationFrame(() => {
      textarea.focus();
      const cursorStart = start + before.length;
      const cursorEnd = cursorStart + selected.length;
      textarea.setSelectionRange(cursorStart, cursorEnd);
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmedTitle = form.title.trim();
    if (!trimmedTitle) {
      setError('Please give your note a title before saving.');
      titleInputRef.current?.focus();
      return;
    }

    // Include any unsubmitted tag sitting in the tag input
    let finalTags = [...form.tags];
    if (tagInput.trim()) {
      for (const part of tagInput.split(',')) {
        const clean = part.trim().toLowerCase().replace(/^#+/, '');
        if (clean && clean.length <= 32 && !finalTags.includes(clean) && finalTags.length < 20) {
          finalTags.push(clean);
        }
      }
    }

    setSubmitting(true);
    setError('');
    try {
      await onSave({
        title: trimmedTitle,
        content: form.content,
        tags: finalTags,
        colour: form.colour,
        pinned: form.pinned,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save the note. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const palette = getColourMeta(form.colour);

  return (
    <dialog
      ref={dialogRef}
      className="note-dialog"
      {...{ closedby: 'any' }}
      aria-labelledby={titleId}
      onClose={onClose}
      style={{
        '--modal-bg': palette.bg,
        '--modal-accent': palette.accent,
        '--modal-border': palette.border,
      }}
    >
      <form className="note-form" onSubmit={handleSubmit} noValidate>
        <div className="modal-accent-bar" aria-hidden="true" />

        <div className="modal-header">
          <div>
            <p className="modal-eyebrow">{isEditing ? 'Edit note' : 'New note'}</p>
            <h2 id={titleId} className="modal-title">
              {isEditing ? 'Update note details' : 'Capture a thought'}
            </h2>
          </div>

          <div className="modal-header-actions">
            <button
              type="button"
              className={`pin-toggle ${form.pinned ? 'is-pinned' : ''}`}
              onClick={() => setForm((prev) => ({ ...prev, pinned: !prev.pinned }))}
              aria-pressed={form.pinned}
              title="Keep this note pinned at the top"
            >
              <Pin size={15} fill={form.pinned ? 'currentColor' : 'none'} />
              <span>{form.pinned ? 'Pinned' : 'Pin'}</span>
            </button>

            <button
              type="button"
              className="icon-btn modal-close"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close dialog"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="modal-body">
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}

          <div className="field">
            <label htmlFor="note-title-input">Title *</label>
            <input
              ref={titleInputRef}
              id="note-title-input"
              type="text"
              maxLength={160}
              value={form.title}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, title: e.target.value }));
                if (error) setError('');
              }}
              placeholder="e.g. Groceries, Daily Routine, Sprint Ideas"
              required
            />
          </div>

          <div className="field">
            <div className="content-header">
              <label htmlFor="note-content-input">Content (Markdown)</label>

              <div className="mode-switch" role="tablist" aria-label="Editor mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'edit'}
                  className={mode === 'edit' ? 'is-active' : ''}
                  onClick={() => setMode('edit')}
                >
                  <PenLine size={13} aria-hidden="true" />
                  Edit
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'preview'}
                  className={mode === 'preview' ? 'is-active' : ''}
                  onClick={() => setMode('preview')}
                >
                  <Eye size={13} aria-hidden="true" />
                  Preview
                </button>
              </div>
            </div>

            {mode === 'edit' ? (
              <div className="editor-shell">
                <div className="md-toolbar" role="toolbar" aria-label="Markdown formatting">
                  <button
                    type="button"
                    title="Heading"
                    onClick={() => insertSnippet('# ', '', 'Heading')}
                  >
                    <Heading2 size={14} />
                  </button>
                  <button
                    type="button"
                    title="Bold"
                    onClick={() => insertSnippet('**', '**', 'bold text')}
                  >
                    <Bold size={14} />
                  </button>
                  <button
                    type="button"
                    title="Bullet list"
                    onClick={() => insertSnippet('- ', '', 'item')}
                  >
                    <List size={14} />
                  </button>
                  <button
                    type="button"
                    title="Task checkbox"
                    onClick={() => insertSnippet('- [ ] ', '', 'task')}
                  >
                    <CheckSquare size={14} />
                  </button>
                  <button
                    type="button"
                    title="Inline code"
                    onClick={() => insertSnippet('`', '`', 'code')}
                  >
                    <Code size={14} />
                  </button>
                  <span className="md-safe-hint">HTML safely escaped</span>
                </div>
                <textarea
                  ref={contentRef}
                  id="note-content-input"
                  rows={8}
                  value={form.content}
                  onChange={(e) => setForm((prev) => ({ ...prev, content: e.target.value }))}
                  placeholder={'# Groceries\n- Milk\n- Bread\n- Coffee beans'}
                />
              </div>
            ) : (
              <div className="preview-shell" role="tabpanel" aria-label="Safe Markdown preview">
                <SafeMarkdown content={form.content} />
              </div>
            )}
          </div>

          <div className="field">
            <label htmlFor="note-tags-input">Tags</label>
            <div className="tags-editor">
              {form.tags.map((tag) => (
                <span key={tag} className="editor-tag">
                  #{tag}
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    aria-label={`Remove tag ${tag}`}
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
              <input
                id="note-tags-input"
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
                placeholder={form.tags.length === 0 ? 'Add tag and press Enter (e.g. study, daily)' : 'Add another...'}
              />
              {tagInput.trim() && (
                <button
                  type="button"
                  className="add-tag-btn"
                  onClick={() => addTagsFromText(tagInput)}
                >
                  <Plus size={13} />
                  Add
                </button>
              )}
            </div>
          </div>

          <div className="field">
            <span className="field-label">Card mood colour</span>
            <div className="colour-picker" role="radiogroup" aria-label="Choose card colour">
              {NOTE_COLOURS.map((swatch) => {
                const selected = form.colour === swatch.id;
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={swatch.label}
                    title={swatch.label}
                    className={`colour-swatch ${selected ? 'is-selected' : ''}`}
                    style={{
                      backgroundColor: swatch.bg,
                      borderColor: selected ? swatch.accent : swatch.border,
                      boxShadow: selected ? `0 0 0 2px ${swatch.accent}33` : undefined,
                    }}
                    onClick={() => setForm((prev) => ({ ...prev, colour: swatch.id }))}
                  >
                    <span className="swatch-dot" style={{ backgroundColor: swatch.accent }} />
                    <span className="swatch-name">{swatch.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => dialogRef.current?.close()}
            disabled={submitting}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : isEditing ? 'Save changes' : 'Create note'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
