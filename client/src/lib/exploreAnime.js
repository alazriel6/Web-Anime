export const WEEKDAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

export function todayInJakarta() {
  const day = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "Asia/Jakarta" }).format(new Date());
  return ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].indexOf(day);
}

export function exploreAnimePath(anime, localIds = new Map()) {
  const local = anime.mal_id && localIds.get(Number(anime.mal_id));
  if (local) return `/anime/${local}`;
  if (["mal", "anilist"].includes(anime.provider) && Number(anime.provider_id) > 0) return `/jelajahi/anime/${anime.provider}/${Number(anime.provider_id)}`;
  const anilist = anime.source_id?.match(/^anilist:(\d+)$/)?.[1];
  if (anilist) return `/jelajahi/anime/anilist/${anilist}`;
  return Number(anime.mal_id) > 0 ? `/jelajahi/anime/mal/${Number(anime.mal_id)}` : null;
}

export function airingTime(value) {
  if (!Number.isFinite(Number(value)) || Number(value) <= 0) return "Jam belum tersedia";
  return `${new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(Number(value) * 1000))} WIB`;
}
