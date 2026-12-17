import { Link } from "react-router-dom";
import { Clock3 } from "lucide-react";
import AnimePoster from "../AnimePoster.jsx";
import { formatAnimeTitle } from "../../lib/displayTitle.js";
import { formatReleaseDate } from "../../lib/anime.js";
import { airingTime, exploreAnimePath } from "../../lib/exploreAnime.js";

export default function ExploreAnimeCard({ anime, localIds, source, schedule = false }) {
  const path = exploreAnimePath(anime, localIds);
  return <article className={schedule ? "explore-schedule-card" : "explore-card"}>
    <Link to={path} className="explore-poster-link" aria-label={`Detail ${formatAnimeTitle(anime.title)}`}><AnimePoster src={anime.image} className="explore-poster" /></Link>
    <div className="explore-card-copy">
      {schedule && <span className="explore-airing-time"><Clock3 size={13} aria-hidden="true" />{airingTime(anime.airing_at)}</span>}
      <h2><Link to={path}>{formatAnimeTitle(anime.title)}</Link></h2>
      {schedule ? <p>{Number(anime.airing_episode) > 0 ? `Episode ${anime.airing_episode}` : anime.anime_type || "TV"}</p> : <>
        <p>{[anime.anime_type, anime.total_episodes ? `${anime.total_episodes} episode` : null].filter(Boolean).join(" · ")}</p>
        {anime.release_date && <p><time dateTime={anime.release_date}>{formatReleaseDate(anime.release_date)}</time></p>}
        {Number(anime.score ?? anime.mal_score) > 0 && <span className="explore-score"><strong>{Number(anime.score ?? anime.mal_score).toFixed(2)}</strong>{source === "AniList" ? "AniList" : "MAL"}</span>}
      </>}
    </div>
  </article>;
}
