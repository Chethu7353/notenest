const CLIENT_ID =
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `tab-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

export function getClientId() {
  return CLIENT_ID;
}

async function parseResponse(res) {
  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }
  if (!res.ok) {
    const message = data && data.error ? data.error : `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function fetchNotes({ tag, q } = {}) {
  const params = new URLSearchParams();
  if (tag) params.set('tag', tag);
  if (q) params.set('q', q);
  const query = params.toString();
  const res = await fetch(query ? `/notes?${query}` : '/notes');
  return parseResponse(res);
}

export async function createNote(payload) {
  const res = await fetch('/notes', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Client-Id': CLIENT_ID,
    },
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}

export async function updateNote(id, payload) {
  const res = await fetch(`/notes/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'X-Client-Id': CLIENT_ID,
    },
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}

export async function deleteNote(id) {
  const res = await fetch(`/notes/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      'X-Client-Id': CLIENT_ID,
    },
  });
  return parseResponse(res);
}

export function subscribeToNotes({ onStatus, onCreated, onUpdated, onDeleted }) {
  const source = new EventSource('/events');

  onStatus?.('connecting');

  source.addEventListener('connected', () => {
    onStatus?.('live');
  });

  source.addEventListener('open', () => {
    onStatus?.('live');
  });

  source.addEventListener('error', () => {
    onStatus?.('reconnecting');
  });

  source.addEventListener('note:created', (event) => {
    try {
      const payload = JSON.parse(event.data);
      if (payload?.note) onCreated?.(payload.note, payload.clientId);
    } catch {
      // ignore malformed event payloads
    }
  });

  source.addEventListener('note:updated', (event) => {
    try {
      const payload = JSON.parse(event.data);
      if (payload?.note) onUpdated?.(payload.note, payload.clientId);
    } catch {
      // ignore malformed event payloads
    }
  });

  source.addEventListener('note:deleted', (event) => {
    try {
      const payload = JSON.parse(event.data);
      if (payload?.id) onDeleted?.(payload.id, payload.title, payload.clientId);
    } catch {
      // ignore malformed event payloads
    }
  });

  return () => {
    source.close();
  };
}
