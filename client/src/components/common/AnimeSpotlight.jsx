import { formatAnimeTitle } from "../../lib/displayTitle.js";
import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import AnimePoster from "../AnimePoster.jsx";
import AnimeNote from "../AnimeNote.jsx";
import AnimeRatingBadge from "../AnimeRatingBadge.jsx";
import AnimeBannerArtwork from "./AnimeBannerArtwork.jsx";
import { externalAnimeUrl, recordAnimeClick } from "../../lib/anime.js";
import "../../styles/animeSpotlight.css";

export default function AnimeSpotlight({ anime, loading }) {
  const [selectedId, setSelectedId] = useState(null);
  const choices = useRef(null);
  const featured = useMemo(() => {
    const selected = anime.filter(item => item.featured);
    return selected.length ? selected : [...anime].filter(item => Number(item.rating) > 0 && item.image)
      .sort((a, b) => Number(b.rating) - Number(a.rating) || Number(b.mal_score) - Number(a.mal_score) || Number(a.id) - Number(b.id)).slice(0, 4);
  }, [anime]);
  const index = Math.max(0, featured.findIndex(item => String(item.id) === String(selectedId)));
  const current = featured[index];

  if (loading) return <section className="anime-spotlight anime-spotlight--loading" aria-label="Sorotan anime" aria-busy="true"><div className="anime-spotlight-loading-copy"><span className="site-eyebrow">SOROTAN KOLEKSI</span><p role="status">Memuat pilihan anime…</p></div></section>;
  if (!current) return null;

  const description = current.synopsis_excerpt?.trim();
  const url = externalAnimeUrl(current.url);
  const season = current.seasons?.filter(Boolean)[0] || current.release_date?.slice(0, 4);
  const metadata = [season, current.anime_type, Number(current.total_episodes) > 0 ? `${current.total_episodes} episode` : null].filter(Boolean);

  function choose(nextIndex) {
    const next = (nextIndex + featured.length) % featured.length;
    setSelectedId(featured[next].id);
    // Keep the selected thumbnail visible without scrolling the page.
    const list = choices.current;
    const button = list?.children[next];
    if (list && button) {
      if (button.offsetLeft < list.scrollLeft) list.scrollLeft = button.offsetLeft;
      else if (button.offsetLeft + button.offsetWidth > list.scrollLeft + list.clientWidth) list.scrollLeft = button.offsetLeft + button.offsetWidth - list.clientWidth;
    }
  }

  return (
    <section className="anime-spotlight" aria-label="Sorotan anime">
      <div className="anime-spotlight-feature">
        <AnimeBannerArtwork anime={current} className="anime-spotlight-art" />
        <div className="anime-spotlight-copy" aria-live="polite" aria-atomic="true">
          <span className="anime-spotlight-label">{featured.some(item => item.featured) ? "SOROTAN KOLEKSI" : "RATING TERTINGGI JACOB"}</span>
          <p className="anime-spotlight-meta">{metadata.map(item => <span key={item}>{item}</span>)}</p>
          <h2 title={formatAnimeTitle(current.title)}>{formatAnimeTitle(current.title)}</h2>
          {description ? <p className="anime-spotlight-description">{description}</p> : <AnimeNote note={current.note} />}
          <div className="anime-spotlight-rating">
            {Number(current.rating) > 0 && <AnimeRatingBadge score={current.rating} />}
            {Number(current.mal_score) > 0 && <span><strong>{Number(current.mal_score).toFixed(2)}</strong><span>MAL</span></span>}
          </div>
          <div className="anime-spotlight-actions">
            <Link className="site-button site-button--primary" to={`/anime/${current.id}`}>Lihat detail<ArrowRight size={16} /></Link>
            {url && <a className="anime-spotlight-open" href={url} target="_blank" rel="noopener noreferrer" onClick={() => recordAnimeClick(current.id)}>Buka anime<ArrowUpRight size={15} /></a>}
          </div>
        </div>
        {featured.length > 1 && <div className="anime-spotlight-navigation"><span aria-label={`Pilihan ${index + 1} dari ${featured.length}`}>{index + 1}<span> / {featured.length}</span></span><button type="button" aria-label="Anime sorotan sebelumnya" onClick={() => choose(index - 1)}><ChevronLeft size={18} /></button><button type="button" aria-label="Anime sorotan berikutnya" onClick={() => choose(index + 1)}><ChevronRight size={18} /></button></div>}
      </div>
      {featured.length > 1 && <div className="anime-spotlight-choices" ref={choices} role="group" aria-label="Pilih anime sorotan">{featured.map((item, itemIndex) => <button key={item.id} type="button" aria-pressed={itemIndex === index} onClick={() => choose(itemIndex)}><AnimePoster src={item.image} /><span><strong>{formatAnimeTitle(item.title)}</strong><small>{item.seasons?.filter(Boolean)[0] || item.release_date?.slice(0, 4) || "Lihat anime"}</small></span></button>)}</div>}
    </section>
  );
}
