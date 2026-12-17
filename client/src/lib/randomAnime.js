export const RANDOM_ANIME_INTERVAL_MS = 5 * 60 * 1000;

export function sampleAnime(anime, count = 5, previousIds = [], random = Math.random) {
  const unique = [...new Map(anime.filter(item => item.id != null).map(item => [String(item.id), item])).values()];
  const previous = new Set(previousIds.map(String));
  const fresh = unique.filter(item => !previous.has(String(item.id)));
  const repeated = unique.filter(item => previous.has(String(item.id)));
  function take(pool, limit) {
    const result = [];
    for (let index = 0; index < Math.min(limit, pool.length); index++) {
      const picked = index + Math.floor(random() * (pool.length - index));
      [pool[index], pool[picked]] = [pool[picked], pool[index]];
      result.push(pool[index]);
    }
    return result;
  }
  const selected = take(fresh, count);
  return [...selected, ...take(repeated, count - selected.length)];
}
