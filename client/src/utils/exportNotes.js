import { formatShortDate, sortNotes } from '../constants';

export function buildMarkdownDocument(notes) {
  const sorted = sortNotes(notes);
  const exportedAt = new Date().toLocaleString();
  const pinned = sorted.filter((n) => n.pinned);
  const others = sorted.filter((n) => !n.pinned);

  const lines = [
    '# NoteNest Export',
    '',
    `> Exported on ${exportedAt} · ${sorted.length} ${sorted.length === 1 ? 'note' : 'notes'}`,
    '',
  ];

  const renderSection = (heading, items) => {
    if (items.length === 0) return;
    lines.push(`## ${heading}`, '');
    for (const note of items) {
      lines.push(`### ${note.pinned ? '📌 ' : ''}${note.title}`);
      const meta = [];
      if (note.tags?.length) meta.push(`**Tags:** ${note.tags.map((t) => `#${t}`).join(' ')}`);
      if (note.colour) meta.push(`**Colour:** ${note.colour}`);
      if (note.createdAt) meta.push(`**Created:** ${formatShortDate(note.createdAt)}`);
      if (meta.length) {
        lines.push('', meta.join(' · '));
      }
      if (note.content && note.content.trim()) {
        lines.push('', note.content.trim());
      }
      lines.push('', '---', '');
    }
  };

  renderSection('Pinned Notes', pinned);
  renderSection(pinned.length > 0 ? 'Other Notes' : 'Notes', others);

  return lines.join('\n').trimEnd() + '\n';
}

export function downloadNotesAsMarkdown(notes) {
  const markdown = buildMarkdownDocument(notes);
  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `notenest-notes-${stamp}.md`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportNotesAsPdf() {
  window.print();
}
