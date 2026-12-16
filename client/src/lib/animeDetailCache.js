const details = new Map();
const MAX_AGE = 60000;

export function readAnimeDetail(id) {
  const key = String(id);
  const entry = details.get(key);
  if (!entry) return null;
  if (Date.now() - entry.savedAt >= MAX_AGE) { details.delete(key); return null; }
  return entry.anime;
}

export function rememberAnimeDetail(anime) {
  const key = String(anime.id);
  details.delete(key);
  details.set(key, { anime, savedAt: Date.now() });
  while (details.size > 30) details.delete(details.keys().next().value);
}

export function invalidateAnimeDetail(id) {
  if (id == null) details.clear();
  else details.delete(String(id));
}
