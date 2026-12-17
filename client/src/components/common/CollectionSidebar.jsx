import { Link } from "react-router-dom";
import { ArrowUpRight, SlidersHorizontal } from "lucide-react";
import AnimePoster from "../AnimePoster.jsx";
import AnimeRatingBadge from "../AnimeRatingBadge.jsx";
import { seasonCompare } from "../../lib/anime.js";
import { WATCH_STATUSES } from "../../lib/watchStatus.js";
import useIsAdmin from "../../hooks/useIsAdmin.js";

export default function CollectionSidebar({ anime, params, onFilter }) {
  const isAdmin = useIsAdmin();
  const genres = [...new Set(anime.flatMap(item => item.genres || []).filter(Boolean))].sort();
  const seasons = [...new Set(anime.flatMap(item => item.seasons || []).filter(Boolean))].sort(seasonCompare);
  const years = [...new Set(anime.map(item => item.release_date?.slice(0, 4)).filter(Boolean))].sort((a, b) => Number(b) - Number(a));
  const recommended = [...anime].filter(item => Number(item.rating) > 0).sort((a, b) => Number(b.rating) - Number(a.rating)).slice(0, 5);
  const trending = [...anime].filter(item => Number(item.click_count) > 0).sort((a, b) => Number(b.click_count) - Number(a.click_count)).slice(0, 3);
  return (
    <aside className="collection-sidebar">
      {onFilter && <section className="collection-panel collection-filter-panel"><h2><SlidersHorizontal size={16} />Saring koleksi</h2><div className="collection-filter-fields">
        <div className="collection-filter-field"><label htmlFor="filter-genre">Genre</label><select id="filter-genre" value={params.get("genre") || ""} onChange={event => onFilter({ genre: event.target.value })}><option value="">Semua genre</option>{genres.map(name => <option key={name}>{name}</option>)}</select></div>
        <div className="collection-filter-field"><label htmlFor="filter-season">Musim</label><select id="filter-season" value={params.get("season") || ""} onChange={event => onFilter({ season: event.target.value })}><option value="">Semua musim</option>{seasons.map(name => <option key={name}>{name}</option>)}</select></div>
        <div className="collection-filter-field"><label htmlFor="filter-year">Tahun rilis</label><select id="filter-year" value={params.get("tahun") || ""} onChange={event => onFilter({ tahun: event.target.value })}><option value="">Semua tahun</option>{years.map(name => <option key={name}>{name}</option>)}</select></div>
        <div className="collection-filter-field"><label htmlFor="filter-status">Tontonan Jacob</label><select id="filter-status" value={params.get("status") || ""} onChange={event => onFilter({ status: event.target.value })}><option value="">Semua status</option>{WATCH_STATUSES.map(status => <option key={status.value} value={status.value}>{status.label}</option>)}</select></div>
      </div>{["genre", "season", "tahun", "status"].some(key => params.get(key)) && <button className="collection-reset" type="button" onClick={() => onFilter({ genre: "", season: "", tahun: "", status: "" })}>Reset filter</button>}</section>}
      {recommended.length > 0 && <section className="collection-panel collection-recommendations"><div className="collection-panel-title"><h2>Pilihan Jacob</h2><span>{isAdmin ? "Rating admin" : "Rating Jacob"}</span></div>{recommended.map(item => <Link key={item.id} to={`/anime/${item.id}`} className="collection-recommendation"><AnimePoster src={item.image} /><div><strong>{item.title}</strong><AnimeRatingBadge score={item.rating} label="/ 10" /></div></Link>)}</section>}
      {trending.length > 0 && <section className="collection-panel collection-recommendations"><div className="collection-panel-title"><h2>Sedang populer</h2><span>Sering dibuka</span></div>{trending.map(item => <Link key={item.id} to={`/anime/${item.id}`} className="collection-recommendation"><AnimePoster src={item.image} /><div><strong>{item.title}</strong><span>{Number(item.click_count).toLocaleString("id-ID")} kali dibuka</span></div></Link>)}</section>}
      <section className="collection-panel collection-sources"><h2>Referensi anime</h2><a href="https://kusonime.com/" target="_blank" rel="noopener noreferrer">Kusonime<ArrowUpRight size={14} /></a><a href="https://otakudesu.best/" target="_blank" rel="noopener noreferrer">Otakudesu<ArrowUpRight size={14} /></a></section>
    </aside>
  );
}
