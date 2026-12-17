import { formatAnimeTitle } from "../lib/displayTitle.js";
import { Link } from "react-router-dom";
import { ArrowUpRight, CalendarDays, Pencil } from "lucide-react";
import { externalAnimeUrl, formatReleaseDate, recordAnimeClick } from "../lib/anime.js";
import AnimePoster from "./AnimePoster.jsx";
import AnimeWatchStatus from "./AnimeWatchStatus.jsx";
import useIsAdmin from "../hooks/useIsAdmin.js";
import AnimeRatingBadge from "./AnimeRatingBadge.jsx";
import AnimeNote from "./AnimeNote.jsx";

function AnimeRatings({ anime }) {
  return <div className="collection-ratings"><AnimeRatingBadge score={anime.rating} /><span className="collection-mal"><strong>{Number(anime.mal_score) > 0 ? Number(anime.mal_score).toFixed(2) : "—"}</strong><small>MAL</small></span></div>;
}

function OpenAnimeLink({ anime }) {
  const url = externalAnimeUrl(anime.url);
  return url ? <a href={url} target="_blank" rel="noopener noreferrer" onClick={() => recordAnimeClick(anime.id)} className="collection-open-anime">Buka anime<ArrowUpRight size={14} /></a> : null;
}

export function AnimeListCard({ anime }) {
  const isAdmin = useIsAdmin();
  return (
    <article className="collection-anime-card">
      <Link className="collection-poster-link" to={`/anime/${anime.id}`} aria-label={`Detail ${formatAnimeTitle(anime.title)}`}><AnimePoster src={anime.image} title={`Poster ${formatAnimeTitle(anime.title)}`} className="collection-poster" /></Link>
      <div className="collection-anime-info">
        <div className="collection-anime-topline"><span>{anime.seasons?.filter(Boolean).join(" · ") || anime.release_date?.slice(0, 4) || "Musim belum diketahui"}</span>{isAdmin && <Link to={`/anime-edit/${anime.id}`} className="collection-edit-link" title="Khusus admin" aria-label={`Edit ${formatAnimeTitle(anime.title)}`}><Pencil size={13} />Edit</Link>}</div>
        <h2><Link to={`/anime/${anime.id}`}>{formatAnimeTitle(anime.title)}</Link></h2>
        <div className="collection-anime-meta"><span><CalendarDays size={12} /><time dateTime={anime.release_date?.slice(0, 10)}>{formatReleaseDate(anime.release_date)}</time></span><span>{anime.total_episodes ?? "—"} episode</span></div>
        <AnimeNote note={anime.note} />
        <div className="collection-anime-tags">{anime.genres?.filter(Boolean).map(name => <Link key={name} to={`/?genre=${encodeURIComponent(name)}`}>{name}</Link>)}</div>
        <AnimeWatchStatus anime={anime} compact />
        <div className="collection-anime-bottom"><AnimeRatings anime={anime} /><div className="collection-detail-links"><Link className="collection-open-anime" to={`/anime/${anime.id}`}>{anime.has_review ? "Detail & ulasan" : "Lihat detail"}</Link><OpenAnimeLink anime={anime} /></div></div>
      </div>
    </article>
  );
}

export function AnimePosterCard({ anime }) {
  const isAdmin = useIsAdmin();
  return (
    <article className="collection-poster-card">
      <Link className="collection-grid-poster-link" to={`/anime/${anime.id}`} aria-label={`Detail ${formatAnimeTitle(anime.title)}`}><AnimePoster src={anime.image} title={`Poster ${formatAnimeTitle(anime.title)}`} className="collection-grid-poster" /></Link>
      <div className="collection-poster-card-body">
        <h2><Link to={`/anime/${anime.id}`} title={formatAnimeTitle(anime.title)}>{formatAnimeTitle(anime.title)}</Link></h2>
        <p className="collection-poster-card-meta">{[anime.release_date?.slice(0, 4), Number(anime.total_episodes) > 0 ? `${anime.total_episodes} episode` : ""].filter(Boolean).join(" · ") || "Rilis belum diketahui"}</p>
        <AnimeRatings anime={anime} />
        <AnimeWatchStatus anime={anime} compact />
        <AnimeNote note={anime.note} />
        <div className="collection-poster-card-links"><OpenAnimeLink anime={anime} />{anime.has_review && <Link to={`/anime/${anime.id}`} className="collection-open-anime">Ulasan Jacob</Link>}{isAdmin && <Link to={`/anime-edit/${anime.id}`} className="collection-edit-link" aria-label={`Edit ${formatAnimeTitle(anime.title)}`}><Pencil size={13} />Edit</Link>}</div>
      </div>
    </article>
  );
}
