export const WATCH_STATUSES = [
  { value: "untracked", label: "Belum dicatat" },
  { value: "plan_to_watch", label: "Ingin ditonton" },
  { value: "watching", label: "Sedang ditonton" },
  { value: "completed", label: "Selesai" },
  { value: "on_hold", label: "Ditunda" },
  { value: "dropped", label: "Dihentikan" },
];

export function getWatchStatus(value) {
  return WATCH_STATUSES.find(status => status.value === value) || WATCH_STATUSES[0];
}

export function watchProgress(anime) {
  const watched = Number(anime.watched_episodes) || 0;
  const total = Number(anime.total_episodes) || 0;
  return total > 0 ? `${watched} / ${total} episode` : watched > 0 ? `${watched} episode ditonton` : "Jumlah episode belum dicatat";
}
