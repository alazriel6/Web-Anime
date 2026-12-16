export function formatReleaseDate(value) {
  const date = value?.slice(0, 10);
  if (!date) return "Belum diketahui";
  const parsed = new Date(`${date}T00:00:00`);
  if (!Number.isFinite(parsed.getTime())) return "Belum diketahui";
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" }).format(parsed);
}

export function seasonCompare(a, b) {
  const [seasonA, yearA] = a.split(" ");
  const [seasonB, yearB] = b.split(" ");
  const order = ["Winter", "Spring", "Summer", "Fall"];
  return Number(yearB) - Number(yearA) || order.indexOf(seasonA) - order.indexOf(seasonB);
}

export function externalAnimeUrl(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch { return null; }
}

export function recordAnimeClick(id) {
  // Keep a native link so opening a new tab does not wait for a network request.
  fetch(`/api/anime/${id}/click`, { method: "POST", keepalive: true }).catch(() => {});
}
