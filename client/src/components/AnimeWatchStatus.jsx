import { getWatchStatus, watchProgress } from "../lib/watchStatus.js";
import "../styles/watchStatus.css";

export default function AnimeWatchStatus({ anime, compact = false, showUntracked = false }) {
  const status = getWatchStatus(anime.watch_status);
  if (compact && status.value === "untracked" && !showUntracked) return null;
  const progress = watchProgress(anime);
  const tracked = !["untracked", "plan_to_watch"].includes(status.value);
  const total = Number(anime.total_episodes) || 0;
  return (
    <div className={compact ? "anime-watch-inline" : "anime-watch-summary"} aria-label={`Status tontonan Jacob: ${status.label}${tracked ? `, ${progress}` : ""}`}>
      <div className="anime-watch-description">
        {compact && <span className="anime-watch-owner">Jacob</span>}
        <span className={`anime-watch-badge anime-watch-badge--${status.value}`}>{status.label}</span>
        {tracked && <span className="anime-watch-progress-label">{progress}</span>}
      </div>
      {!compact && tracked && total > 0 && <progress className="anime-watch-progress" value={Math.min(Number(anime.watched_episodes) || 0, total)} max={total} aria-label={`Progres tontonan Jacob: ${progress}`} />}
      {!compact && status.value === "untracked" && <p>Jacob belum mencatat status tontonan anime ini.</p>}
      {!compact && status.value === "plan_to_watch" && <p>Anime ini ada dalam daftar yang ingin ditonton Jacob.</p>}
    </div>
  );
}
