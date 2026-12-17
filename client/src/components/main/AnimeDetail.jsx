import { formatAnimeTitle } from "../../lib/displayTitle.js";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, Pencil, Play } from "lucide-react";
import { externalAnimeUrl, formatReleaseDate, recordAnimeClick } from "../../lib/anime.js";
import useIsAdmin from "../../hooks/useIsAdmin.js";
import AnimePoster from "../AnimePoster.jsx";
import AnimeNote from "../AnimeNote.jsx";
import AnimeRatingBadge from "../AnimeRatingBadge.jsx";
import AnimeWatchStatus from "../AnimeWatchStatus.jsx";
import CollectionState from "../common/CollectionState.jsx";
import AnimeBannerArtwork from "../common/AnimeBannerArtwork.jsx";
import useAnimeDetail from "../../hooks/useAnimeDetail.js";
import useExploreData from "../../hooks/useExploreData.js";
import AnimeTrailer from "../common/AnimeTrailer.jsx";
import AnimeSynopsis from "../common/AnimeSynopsis.jsx";
import { trailerEmbed } from "../../lib/trailer.js";
import "../../styles/content.css";
import "../../styles/animeDetail.css";

export default function AnimeDetail() {
  const { id } = useParams();
  return <AnimeDetailContent key={id} id={id} />;
}

function AnimeDetailContent({ id }) {
  const isAdmin = useIsAdmin();
  const { anime, loading, error, notFound, reload } = useAnimeDetail(id);
  const remote = useExploreData(anime?.mal_id && !anime.trailer_url ? `/explore/anime/mal/${anime.mal_id}` : null);

  if (!anime && loading) return <AnimeDetailLoading />;
  if (notFound || !anime) return <main className="collection-page"><Link to="/" className="site-back-link"><ArrowLeft size={15} />Kembali ke koleksi</Link>{notFound ? <CollectionState><h1>Anime tidak ditemukan</h1><p>Anime ini mungkin sudah dihapus atau alamatnya tidak tepat.</p><Link to="/" className="site-button">Jelajahi koleksi</Link></CollectionState> : <CollectionState error={error} onRetry={reload} />}</main>;

  const url = externalAnimeUrl(anime.url);
  const trailer = anime.trailer_url || remote.data?.anime?.trailer_url;
  const review = anime.jacob_review?.trim();
  const sourceUrl = externalAnimeUrl(anime.metadata_source_url) || (Number(anime.mal_id) > 0 ? `https://myanimelist.net/anime/${anime.mal_id}` : null);
  return (
    <main className="collection-page anime-detail-page">
      <Link to="/" className="site-back-link"><ArrowLeft size={15} />Kembali ke koleksi</Link>
      {error && <div className="anime-detail-load-notice" role="alert">Detail lengkap belum bisa dimuat. <button type="button" onClick={reload}>Coba lagi</button></div>}
      <article className="anime-detail-hero" aria-busy={loading}>
        <AnimeBannerArtwork anime={anime} className="anime-detail-banner" variant="detail" />
        <div className="anime-detail-summary">
        <AnimePoster src={anime.image} title={`Poster ${formatAnimeTitle(anime.title)}`} className="anime-detail-poster" />
        <div className="anime-detail-intro">
          <span className="site-eyebrow">DETAIL ANIME</span>
          <h1>{formatAnimeTitle(anime.title)}</h1>
          <div className="anime-detail-genres">{anime.genres?.filter(Boolean).map(name => <Link key={name} to={`/?genre=${encodeURIComponent(name)}`}>{name}</Link>)}</div>
          <div className="anime-detail-ratings"><AnimeRatingBadge score={anime.rating} label="Rating Jacob" /><span><strong>{Number(anime.mal_score) > 0 ? Number(anime.mal_score).toFixed(2) : "—"}</strong><span>MyAnimeList</span></span></div>
          <dl className="anime-detail-facts">
            <div><dt>Tanggal rilis</dt><dd>{formatReleaseDate(anime.release_date)}</dd></div>
            <div><dt>Jumlah episode</dt><dd>{Number(anime.total_episodes) > 0 ? `${anime.total_episodes} episode` : "Belum diketahui"}</dd></div>
            <div><dt>Studio</dt><dd>{anime.studio || "Belum dicatat"}</dd></div>
            <div><dt>Format / durasi</dt><dd>{anime.anime_type || "Belum dicatat"}{anime.duration_minutes ? ` · ${anime.duration_minutes} menit${anime.anime_type === "Movie" ? "" : " / episode"}` : ""}</dd></div>
            <div className="anime-detail-fact-wide"><dt>Musim rilis</dt><dd>{anime.seasons?.length ? anime.seasons.map(name => <Link key={name} to={`/?season=${encodeURIComponent(name)}`}>{name}</Link>) : "Belum dicatat"}</dd></div>
            {sourceUrl && <div className="anime-detail-fact-wide"><dt>Sumber</dt><dd><a href={sourceUrl} target="_blank" rel="noopener noreferrer">{sourceUrl.startsWith("https://anilist.co/") ? "AniList" : "MyAnimeList"}<ArrowUpRight size={12} /></a></dd></div>}
          </dl>
          <div className="anime-detail-actions">{url && <a className="site-button site-button--primary" href={url} target="_blank" rel="noopener noreferrer" onClick={() => recordAnimeClick(anime.id)}>Buka anime<ArrowUpRight size={15} /></a>}{trailerEmbed(trailer) && <a className="site-button" href="#anime-trailer"><Play size={15} />Trailer</a>}{isAdmin && <Link className="site-button" to={`/anime-edit/${anime.id}`}><Pencil size={15} />Edit detail anime</Link>}</div>
        </div>
        </div>
      </article>
      <div className="anime-detail-grid">
        <div className="anime-detail-sections">
          <AnimeTrailer key={trailer} url={trailer} title={formatAnimeTitle(anime.title)} image={anime.image} />
          <section className="anime-detail-section anime-detail-section--synopsis" aria-labelledby="synopsis-title"><h2 id="synopsis-title">Sinopsis</h2>{loading ? <p className="anime-detail-pending" role="status">Memuat sinopsis…</p> : error ? <p className="anime-detail-empty">Sinopsis belum bisa dimuat.</p> : <AnimeSynopsis text={anime.synopsis} emptyText="Sinopsis belum ditambahkan." />}</section>
          <section className="anime-detail-section" aria-labelledby="review-title"><div className="anime-detail-section-heading"><h2 id="review-title">Ulasan Jacob</h2></div>{loading ? <p className="anime-detail-pending" role="status">Memuat ulasan…</p> : error ? <p className="anime-detail-empty">Ulasan belum bisa dimuat.</p> : review ? anime.review_spoiler ? <details className="anime-review-spoiler"><summary>Ulasan ini mengandung spoiler. Buka ulasan</summary><p className="anime-detail-prose">{review}</p></details> : <p className="anime-detail-prose">{review}</p> : <p className="anime-detail-empty">Jacob belum menulis ulasan untuk anime ini.</p>}</section>
        </div>
        <aside className="anime-detail-sections">
          <section className="anime-detail-section" aria-labelledby="watch-title"><h2 id="watch-title">Tontonan Jacob</h2><AnimeWatchStatus anime={anime} /></section>
          {anime.note?.trim() && <section className="anime-detail-section" aria-labelledby="collection-note-title"><h2 id="collection-note-title">Catatan singkat</h2><AnimeNote note={anime.note} full /></section>}
          {isAdmin && <Link className="anime-detail-admin-note" to={`/anime-edit/${anime.id}`}><Pencil size={14} />Edit catatan</Link>}
        </aside>
      </div>
    </main>
  );
}

function AnimeDetailLoading() {
  return <main className="collection-page anime-detail-page anime-detail-loading" aria-busy="true"><Link to="/" className="site-back-link"><ArrowLeft size={15} />Kembali ke koleksi</Link><article className="anime-detail-hero"><div className="anime-detail-banner" aria-hidden="true" /><div className="anime-detail-summary"><div className="anime-detail-loading-poster" aria-hidden="true" /><div className="anime-detail-intro"><span className="site-eyebrow">DETAIL ANIME</span><p role="status">Memuat detail anime…</p><div className="anime-detail-loading-lines" aria-hidden="true"><span /><span /><span /></div></div></div></article><div className="anime-detail-grid"><section className="anime-detail-section"><h2>Sinopsis</h2><p className="anime-detail-pending">Memuat informasi anime…</p></section><section className="anime-detail-section"><h2>Tontonan Jacob</h2><p className="anime-detail-pending">Memuat catatan tontonan…</p></section></div></main>;
}
