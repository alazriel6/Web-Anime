import { formatAnimeTitle } from "../../lib/displayTitle.js";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import AnimePoster from "../AnimePoster.jsx";
import AnimeRatingBadge from "../AnimeRatingBadge.jsx";
import CollectionFilters from "./CollectionFilters.jsx";
import { WATCH_STATUSES } from "../../lib/watchStatus.js";
import useIsAdmin from "../../hooks/useIsAdmin.js";

export default function CollectionSidebar({ anime, params, onFilter }) {
  const isAdmin = useIsAdmin();
  const recommended = [...anime].filter(item => Number(item.rating) > 0).sort((a, b) => Number(b.rating) - Number(a.rating)).slice(0, 5);
  const trending = [...anime].filter(item => Number(item.click_count) > 0).sort((a, b) => Number(b.click_count) - Number(a.click_count)).slice(0, 3);
  return (
    <aside className="collection-sidebar">
      {onFilter && <CollectionFilters anime={anime} params={params} onFilter={onFilter} />}
      {recommended.length > 0 && <section className="collection-panel collection-recommendations"><div className="collection-panel-title"><h2>Pilihan Jacob</h2><span>{isAdmin ? "Rating admin" : "Rating Jacob"}</span></div>{recommended.map(item => <Link key={item.id} to={`/anime/${item.id}`} className="collection-recommendation"><AnimePoster src={item.image} /><div><strong>{formatAnimeTitle(item.title)}</strong><AnimeRatingBadge score={item.rating} label="/ 10" /></div></Link>)}</section>}
      {trending.length > 0 && <section className="collection-panel collection-recommendations"><div className="collection-panel-title"><h2>Sedang populer</h2><span>Sering dibuka</span></div>{trending.map(item => <Link key={item.id} to={`/anime/${item.id}`} className="collection-recommendation"><AnimePoster src={item.image} /><div><strong>{formatAnimeTitle(item.title)}</strong><span>{Number(item.click_count).toLocaleString("id-ID")} kali dibuka</span></div></Link>)}</section>}
      <section className="collection-panel collection-sources"><h2>Referensi anime</h2><a href="https://kusonime.com/" target="_blank" rel="noopener noreferrer">Kusonime<ArrowUpRight size={14} /></a><a href="https://otakudesu.best/" target="_blank" rel="noopener noreferrer">Otakudesu<ArrowUpRight size={14} /></a></section>
    </aside>
  );
}
