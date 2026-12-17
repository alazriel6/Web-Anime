// Keep proper names, acronyms, punctuation and the stored/searchable title intact.
const minorWords = new Set(["no", "na", "wa", "wo", "ni", "to", "de", "ga", "and", "of", "the", "in", "on", "for", "with"]);

export function formatAnimeTitle(title) {
  return String(title ?? "").trim().split(/\s+/).map((word, index) =>
    index > 0 && minorWords.has(word.toLowerCase()) ? word.toLowerCase() : word).join(" ");
}
