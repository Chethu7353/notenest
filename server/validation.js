'use strict';

const ALLOWED_COLOURS = new Set([
  'cream',
  'gold',
  'teal',
  'coral',
  'plum',
  'sage',
  'sky',
  'rose',
]);

const MAX_TITLE_LENGTH = 160;
const MAX_CONTENT_LENGTH = 50000;
const MAX_TAGS = 20;
const MAX_TAG_LENGTH = 32;

function normalizeTags(rawTags) {
  if (rawTags === undefined || rawTags === null) return [];

  let list;
  if (Array.isArray(rawTags)) {
    list = rawTags;
  } else if (typeof rawTags === 'string') {
    list = rawTags.split(',');
  } else {
    return { error: 'tags must be an array of strings or a comma-separated string.' };
  }

  const seen = new Set();
  const normalized = [];
  for (const item of list) {
    if (typeof item !== 'string') {
      return { error: 'Each tag must be a string.' };
    }
    const clean = item.trim().toLowerCase().replace(/^#+/, '');
    if (!clean) continue;
    if (clean.length > MAX_TAG_LENGTH) {
      return { error: `Tag "${clean.slice(0, 16)}…" exceeds ${MAX_TAG_LENGTH} characters.` };
    }
    if (!seen.has(clean)) {
      seen.add(clean);
      normalized.push(clean);
    }
    if (normalized.length >= MAX_TAGS) break;
  }
  return normalized;
}

function validateCreateNote(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be a JSON object.' };
  }

  if (typeof body.title !== 'string' || body.title.trim().length === 0) {
    return { error: 'Title is required and must be a non-empty string.' };
  }
  const title = body.title.trim();
  if (title.length > MAX_TITLE_LENGTH) {
    return { error: `Title must be ${MAX_TITLE_LENGTH} characters or fewer.` };
  }

  const content = body.content === undefined || body.content === null ? '' : body.content;
  if (typeof content !== 'string') {
    return { error: 'Content must be a string.' };
  }
  if (content.length > MAX_CONTENT_LENGTH) {
    return { error: `Content must be ${MAX_CONTENT_LENGTH} characters or fewer.` };
  }

  const tagsResult = normalizeTags(body.tags);
  if (tagsResult && !Array.isArray(tagsResult) && tagsResult.error) {
    return tagsResult;
  }

  let colour = 'cream';
  if (body.colour !== undefined && body.colour !== null && body.colour !== '') {
    if (typeof body.colour !== 'string') {
      return { error: 'colour must be a string.' };
    }
    const lowerColour = body.colour.trim().toLowerCase();
    colour = ALLOWED_COLOURS.has(lowerColour) ? lowerColour : 'cream';
  }

  let pinned = false;
  if (body.pinned !== undefined && body.pinned !== null) {
    if (typeof body.pinned !== 'boolean') {
      return { error: 'pinned must be a boolean (true or false).' };
    }
    pinned = body.pinned;
  }

  return {
    data: {
      title,
      content,
      tags: tagsResult,
      colour,
      pinned,
    },
  };
}

function validateUpdateNote(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be a JSON object.' };
  }

  const patch = {};

  if (Object.prototype.hasOwnProperty.call(body, 'title')) {
    if (typeof body.title !== 'string' || body.title.trim().length === 0) {
      return { error: 'Title must be a non-empty string.' };
    }
    const title = body.title.trim();
    if (title.length > MAX_TITLE_LENGTH) {
      return { error: `Title must be ${MAX_TITLE_LENGTH} characters or fewer.` };
    }
    patch.title = title;
  }

  if (Object.prototype.hasOwnProperty.call(body, 'content')) {
    if (typeof body.content !== 'string') {
      return { error: 'Content must be a string.' };
    }
    if (body.content.length > MAX_CONTENT_LENGTH) {
      return { error: `Content must be ${MAX_CONTENT_LENGTH} characters or fewer.` };
    }
    patch.content = body.content;
  }

  if (Object.prototype.hasOwnProperty.call(body, 'tags')) {
    const tagsResult = normalizeTags(body.tags);
    if (tagsResult && !Array.isArray(tagsResult) && tagsResult.error) {
      return tagsResult;
    }
    patch.tags = tagsResult;
  }

  if (Object.prototype.hasOwnProperty.call(body, 'colour')) {
    if (typeof body.colour !== 'string') {
      return { error: 'colour must be a string.' };
    }
    const lowerColour = body.colour.trim().toLowerCase();
    patch.colour = ALLOWED_COLOURS.has(lowerColour) ? lowerColour : 'cream';
  }

  if (Object.prototype.hasOwnProperty.call(body, 'pinned')) {
    if (typeof body.pinned !== 'boolean') {
      return { error: 'pinned must be a boolean (true or false).' };
    }
    patch.pinned = body.pinned;
  }

  if (Object.keys(patch).length === 0) {
    return { error: 'Provide at least one field to update (title, content, tags, colour, pinned).' };
  }

  return { data: patch };
}

module.exports = {
  ALLOWED_COLOURS,
  validateCreateNote,
  validateUpdateNote,
  normalizeTags,
};
