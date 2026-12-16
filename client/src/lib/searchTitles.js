export function normalizeTitle(value) {
  return String(value || "").normalize("NFKD").replace(/\p{M}/gu, "")
    .toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/\s+/g, " ");
}

export function matchesAnimeTitle(title, query) {
  const needle = normalizeTitle(query);
  if (!needle) return true;
  const normalized = normalizeTitle(title);
  return normalized.includes(needle) || normalized.replaceAll(" ", "").includes(needle.replaceAll(" ", ""));
}

export function getTitleSuggestions(anime, query, limit = 6) {
  const needle = normalizeTitle(query);
  if (needle.length < 2) return [];
  return anime.filter(item => matchesAnimeTitle(item.title, needle)).map(item => {
    const title = normalizeTitle(item.title);
    const rank = title === needle ? 0 : title.startsWith(needle) ? 1
      : title.split(" ").some(word => word.startsWith(needle)) ? 2 : title.includes(needle) ? 3 : 4;
    return { item, rank };
  }).sort((a, b) => a.rank - b.rank || a.item.title.localeCompare(b.item.title) || Number(a.item.id) - Number(b.item.id))
    .slice(0, Math.max(0, limit)).map(entry => entry.item);
}
