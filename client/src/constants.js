export const NOTE_COLOURS = [
  { id: 'cream', label: 'Paper', bg: '#FFFDF9', accent: '#6B5A5F', border: '#E8E0DD', tint: '#F4EFEC' },
  { id: 'plum', label: 'Plum', bg: '#F7EEF3', accent: '#5D233D', border: '#E2CFD9', tint: '#ECDEE6' },
  { id: 'gold', label: 'Gold', bg: '#FDF6E7', accent: '#B9811B', border: '#EBD9B2', tint: '#F7EBD0' },
  { id: 'teal', label: 'Teal', bg: '#EDF6F7', accent: '#2A6B72', border: '#C7DFE2', tint: '#DCECEE' },
  { id: 'coral', label: 'Coral', bg: '#FBF0ED', accent: '#B44B39', border: '#E9CEC8', tint: '#F5DFDA' },
  { id: 'sage', label: 'Sage', bg: '#EEF5EF', accent: '#3B6E4C', border: '#CBE0D0', tint: '#DEECE1' },
  { id: 'sky', label: 'Sky', bg: '#EEF3FA', accent: '#355F94', border: '#C9D8EB', tint: '#DEE8F5' },
  { id: 'rose', label: 'Rose', bg: '#FAF0F3', accent: '#A63D62', border: '#E7CBD5', tint: '#F3DFE6' },
];

export const COLOUR_MAP = Object.fromEntries(NOTE_COLOURS.map((c) => [c.id, c]));

export function getColourMeta(colourId) {
  return COLOUR_MAP[colourId] || COLOUR_MAP.cream;
}

export function formatShortDate(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  }).format(date);
}

export function sortNotes(notes) {
  return [...notes].sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) {
      return a.pinned ? -1 : 1;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}
