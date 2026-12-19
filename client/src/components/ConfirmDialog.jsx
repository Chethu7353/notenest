import { useEffect, useId, useRef } from 'react';
import { Trash2, X } from 'lucide-react';

export default function ConfirmDialog({ note, onCancel, onConfirm, deleting }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const isOpen = Boolean(note);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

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

  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog"
      {...{ closedby: 'any' }}
      aria-labelledby={titleId}
      onClose={onCancel}
    >
      <div className="confirm-body">
        <div className="confirm-header">
          <div className="confirm-icon">
            <Trash2 size={18} aria-hidden="true" />
          </div>
          <h2 id={titleId}>Delete note?</h2>
          <button
            type="button"
            className="icon-btn modal-close"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        <p className="confirm-text">
          Are you sure you want to delete <strong>“{note?.title}”</strong>? This change syncs immediately to all open tabs.
        </p>

        <div className="confirm-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={deleting}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={deleting}>
            {deleting ? 'Deleting...' : 'Delete note'}
          </button>
        </div>
      </div>
    </dialog>
  );
}
