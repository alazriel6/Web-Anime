import { formatAnimeTitle } from "../../lib/displayTitle.js";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import AnimePoster from "../AnimePoster.jsx";
import AnimeRatingBadge from "../AnimeRatingBadge.jsx";
import CollectionFilters from "./CollectionFilters.jsx";
import { activityWidget } from "../../lib/collectionPresentation.js";
import useIsAdmin from "../../hooks/useIsAdmin.js";

export default function CollectionSidebar({ anime, params, onFilter }) {
  const isAdmin = useIsAdmin();
  const recommended = [...anime].filter(item => Number(item.rating) > 0).sort((a, b) => Number(b.rating) - Number(a.rating)).slice(0, 5);
  const activity = activityWidget(anime);
  return (
    <aside className="collection-sidebar">
      {onFilter && <CollectionFilters anime={anime} params={params} onFilter={onFilter} />}
      {recommended.length > 0 && <section className="collection-panel collection-recommendations"><div className="collection-panel-title"><h2>Pilihan Jacob</h2><span>{isAdmin ? "Rating admin" : "Rating Jacob"}</span></div>{recommended.map(item => <Link key={item.id} to={`/anime/${item.id}`} className="collection-recommendation"><AnimePoster src={item.image} /><div><strong>{formatAnimeTitle(item.title)}</strong><AnimeRatingBadge score={item.rating} label="/ 10" /></div></Link>)}</section>}
      {activity.items.length > 0 && <section className="collection-panel collection-recommendations"><div className="collection-panel-title"><h2>{activity.title}</h2><span>{activity.caption}</span></div>{activity.items.map(item => <Link key={item.id} to={`/anime/${item.id}`} className="collection-recommendation"><AnimePoster src={item.image} /><div><strong>{formatAnimeTitle(item.title)}</strong><span>{activity.popular ? `${Number(item.click_count).toLocaleString("id-ID")} kali dibuka` : item.seasons?.[0] || item.release_date?.slice(0, 4) || "Lihat detail anime"}</span></div></Link>)}</section>}
      <section className="collection-panel collection-sources"><h2>Referensi anime</h2><a href="https://kusonime.com/" target="_blank" rel="noopener noreferrer">Kusonime<ArrowUpRight size={14} /></a><a href="https://otakudesu.best/" target="_blank" rel="noopener noreferrer">Otakudesu<ArrowUpRight size={14} /></a></section>
    </aside>
  );
}
