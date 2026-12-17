import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { RANDOM_ANIME_INTERVAL_MS, sampleAnime } from "../../lib/randomAnime.js";
import { formatAnimeTitle } from "../../lib/displayTitle.js";
import AnimePoster from "../AnimePoster.jsx";

export default function RandomAnimePanel({ anime }) {
  const [selectedIds, setSelectedIds] = useState(() => sampleAnime(anime).map(item => String(item.id)));
  const catalog = useRef(anime);
  useEffect(() => { catalog.current = anime; }, [anime]);

  useEffect(() => {
    let nextRefresh = Date.now() + RANDOM_ANIME_INTERVAL_MS;
    function refresh() {
      if (document.hidden || Date.now() < nextRefresh) return;
      setSelectedIds(previous => sampleAnime(catalog.current, 5, previous).map(item => String(item.id)));
      nextRefresh = Date.now() + RANDOM_ANIME_INTERVAL_MS;
    }
    const timer = window.setInterval(refresh, RANDOM_ANIME_INTERVAL_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, []);

  const byId = new Map(anime.map(item => [String(item.id), item]));
  const selected = selectedIds.map(id => byId.get(id)).filter(Boolean);
  if (!selected.length) return null;
  return <section className="collection-panel collection-recommendations collection-random-anime" aria-labelledby="random-anime-title">
    <div className="collection-panel-title"><h2 id="random-anime-title">Anime acak</h2><span>Tiap 5 menit</span></div>
    {selected.map(item => <Link key={item.id} to={`/anime/${item.id}`} className="collection-recommendation"><AnimePoster src={item.image} /><div><strong>{formatAnimeTitle(item.title)}</strong><span>{[item.seasons?.[0] || item.release_date?.slice(0, 4), Number(item.total_episodes) > 0 ? `${item.total_episodes} episode` : null].filter(Boolean).join(" · ") || "Lihat detail anime"}</span></div></Link>)}
  </section>;
}
