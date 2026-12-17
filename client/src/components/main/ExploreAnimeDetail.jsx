import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, Play } from "lucide-react";
import useExploreData from "../../hooks/useExploreData.js";
import useAnimeCollection from "../../hooks/useAnimeCollection.js";
import { formatAnimeTitle } from "../../lib/displayTitle.js";
import { formatReleaseDate } from "../../lib/anime.js";
import { trailerEmbed } from "../../lib/trailer.js";
import AnimePoster from "../AnimePoster.jsx";
import AnimeBannerArtwork from "../common/AnimeBannerArtwork.jsx";
import AnimeTrailer from "../common/AnimeTrailer.jsx";
import AnimeSynopsis from "../common/AnimeSynopsis.jsx";
import CollectionState from "../common/CollectionState.jsx";
import "../../styles/content.css";
import "../../styles/animeDetail.css";
import "../../styles/animeExplore.css";

export default function ExploreAnimeDetail() {
  const { provider, id } = useParams();
  const { data, loading, error, reload } = useExploreData(`/explore/anime/${provider}/${id}`);
  const { anime: collection } = useAnimeCollection();
  const anime = data?.anime;
  const local = anime?.mal_id && collection.find(item => Number(item.mal_id) === anime.mal_id);
  return <main className="collection-page anime-detail-page">
    <Link to="/jelajahi/ongoing" className="site-back-link"><ArrowLeft size={15} />Jelajahi anime</Link>
    {!anime ? <CollectionState loading={loading} error={error} onRetry={reload} /> : <>
      <article className="anime-detail-hero">
        <AnimeBannerArtwork anime={anime} className="anime-detail-banner" variant="detail" />
        <div className="anime-detail-summary"><AnimePoster src={anime.image} title={`Poster ${formatAnimeTitle(anime.title)}`} className="anime-detail-poster" /><div className="anime-detail-intro">
          <h1>{formatAnimeTitle(anime.title)}</h1>
          <div className="anime-detail-genres">{anime.genres.map(name => <Link key={name} to={`/?genre=${encodeURIComponent(name)}`}>{name}</Link>)}</div>
          {Number(anime.score) > 0 && <p className="explore-score"><strong>{Number(anime.score).toFixed(2)}</strong>{data.source}</p>}
          <dl className="anime-detail-facts"><div><dt>Status</dt><dd>{anime.status === "ongoing" ? "Sedang tayang" : anime.status === "upcoming" ? "Segera tayang" : anime.status === "finished" ? "Selesai tayang" : "Belum diumumkan"}</dd></div><div><dt>Tanggal rilis</dt><dd>{formatReleaseDate(anime.release_date)}</dd></div><div><dt>Jumlah episode</dt><dd>{anime.total_episodes || "Belum diumumkan"}</dd></div><div><dt>Studio</dt><dd>{anime.studio || "Belum diumumkan"}</dd></div><div><dt>Format</dt><dd>{anime.anime_type || "Belum diumumkan"}</dd></div></dl>
          <div className="anime-detail-actions">{local && <Link className="site-button site-button--primary" to={`/anime/${local.id}`}>Lihat di koleksi</Link>}{trailerEmbed(anime.trailer_url) && <a className="site-button" href="#anime-trailer"><Play size={15} />Trailer</a>}<a className="site-button" href={anime.source_url} target="_blank" rel="noopener noreferrer">{data.source}<ArrowUpRight size={15} /></a></div>
        </div></div>
      </article>
      <div className="explore-detail-sections"><section className="anime-detail-section anime-detail-section--synopsis" aria-labelledby="explore-synopsis"><h2 id="explore-synopsis">Sinopsis</h2><AnimeSynopsis text={anime.synopsis} /></section><AnimeTrailer key={anime.trailer_url} url={anime.trailer_url} title={formatAnimeTitle(anime.title)} image={anime.image} /></div>
    </>}
  </main>;
}
