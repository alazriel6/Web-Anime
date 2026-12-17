export const collectionConfig = {
  activity: import.meta.env?.VITE_COLLECTION_ACTIVITY || "auto",
  minimumViews: Math.max(1, Number(import.meta.env?.VITE_POPULARITY_MIN_VIEWS) || 25),
};

export function activityWidget(anime, config = collectionConfig) {
  const opened = anime.filter(item => Number(item.click_count) > 0);
  const enoughViews = opened.length >= 3 && opened.reduce((sum, item) => sum + Number(item.click_count), 0) >= config.minimumViews;
  const popular = config.activity === "popular" || (config.activity === "auto" && enoughViews);
  return {
    popular,
    title: popular ? "Sedang populer" : "Baru ditambahkan",
    caption: popular ? "Sering dibuka" : "Urutan terbaru",
    items: popular ? [...opened].sort((a, b) => Number(b.click_count) - Number(a.click_count)).slice(0, 3)
      : [...anime].sort((a, b) => Number(b.id) - Number(a.id)).slice(0, 3),
  };
}

export function collectionPagination(items, pageSize, rawPage, more = false) {
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const requested = Number(rawPage);
  const page = Math.min(pages, Math.max(1, Number.isSafeInteger(requested) ? requested : 1));
  const start = more ? 0 : (page - 1) * pageSize;
  const end = Math.min(page * pageSize, items.length);
  return { pages, page, start, end, visible: items.slice(start, end) };
}

export function isAppendingCollection(previous, next) {
  if (!previous || previous.pathname !== next.pathname) return false;
  const before = new URLSearchParams(previous.search);
  const after = new URLSearchParams(next.search);
  if (before.get("browse") !== "more" || after.get("browse") !== "more") return false;
  const grows = Number(after.get("page") || 1) > Number(before.get("page") || 1);
  before.delete("page"); after.delete("page");
  before.sort(); after.sort();
  return grows && before.toString() === after.toString();
}
