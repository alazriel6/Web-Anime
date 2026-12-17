import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import AnimePoster from "../AnimePoster.jsx";
import { formatAnimeTitle } from "../../lib/displayTitle.js";
import { formatReleaseDate } from "../../lib/anime.js";
import { exploreAnimePath } from "../../lib/exploreAnime.js";

const categories = [
  { value: "season", label: "Musim ini" },
  { value: "upcoming", label: "Segera tayang" },
  { value: "popular", label: "Populer" },
];
const refreshInterval = 10 * 60 * 1000;

export default function AnimeDiscoveryPanel({ anime }) {
  const [category, setCategory] = useState("season");
  const [feeds, setFeeds] = useState({});
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState("season");
  const [retry, setRetry] = useState(0);
  const tabs = useRef([]);
  useEffect(() => {
    let alive = true, controller, lastAttempt = 0;
    async function load() {
      if (document.hidden) return;
      controller?.abort();
      controller = new AbortController();
      lastAttempt = Date.now();
      setLoading(category);
      try {
        const response = await fetch(`/api/discovery/anime?category=${category}`, { headers: { Accept: "application/json" }, signal: controller.signal });
        const data = await response.json();
        if (!response.ok || !Array.isArray(data?.items)) throw new Error("Anime belum bisa dimuat.");
        if (alive) {
          setFeeds(previous => ({ ...previous, [category]: data }));
          setErrors(previous => ({ ...previous, [category]: "" }));
        }
      } catch (error) {
        if (alive && error.name !== "AbortError") setErrors(previous => ({ ...previous, [category]: "Anime belum bisa dimuat." }));
      } finally { if (alive) setLoading(null); }
    }
    function resume() { if (!document.hidden && Date.now() - lastAttempt >= refreshInterval) load(); }
    load();
    const timer = window.setInterval(load, refreshInterval);
    document.addEventListener("visibilitychange", resume);
    return () => { alive = false; controller?.abort(); window.clearInterval(timer); document.removeEventListener("visibilitychange", resume); };
  }, [category, retry]);

  const feed = feeds[category];
  const localAnime = new Map(anime.filter(item => item.mal_id).map(item => [Number(item.mal_id), item.id]));
  function row(item) {
    const path = exploreAnimePath(item, localAnime);
    const metadata = category === "upcoming" ? item.release_date ? formatReleaseDate(item.release_date) : "Jadwal belum diumumkan"
      : [item.anime_type, Number(item.score ?? item.mal_score) > 0 ? `${Number(item.score ?? item.mal_score).toFixed(2)} ${feed.source === "AniList" ? "AniList" : "MAL"}` : null].filter(Boolean).join(" · ");
    const body = <><AnimePoster src={item.image} /><div className="collection-discovery-copy"><strong>{formatAnimeTitle(item.title)}</strong>{metadata && <span>{metadata}</span>}</div>{!path && <ArrowUpRight className="collection-discovery-external" size={12} aria-hidden="true" />}</>;
    return path ? <Link key={item.source_id || item.mal_id} to={path} className="collection-recommendation">{body}</Link>
      : <a key={item.source_id || item.mal_id} href={item.source_url} className="collection-recommendation" target="_blank" rel="noopener noreferrer">{body}</a>;
  }
  return <section className="collection-panel collection-discovery" aria-labelledby="discovery-title">
    <h2 id="discovery-title">Jelajahi anime</h2>
    <div className="collection-discovery-tabs" role="tablist" aria-label="Jelajahi anime">{categories.map((item, index) => <button key={item.value} ref={element => { tabs.current[index] = element; }} id={`discovery-tab-${item.value}`} type="button" role="tab" aria-selected={category === item.value} aria-controls="discovery-results" tabIndex={category === item.value ? 0 : -1} onClick={() => setCategory(item.value)} onKeyDown={event => {
      let next;
      if (event.key === "ArrowRight") next = (index + 1) % categories.length;
      else if (event.key === "ArrowLeft") next = (index + categories.length - 1) % categories.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = categories.length - 1;
      else return;
      event.preventDefault(); setCategory(categories[next].value); tabs.current[next]?.focus();
    }}>{item.label}</button>)}</div>
    <div id="discovery-results" className="collection-discovery-results" role="tabpanel" aria-labelledby={`discovery-tab-${category}`} aria-busy={!feed && loading === category} tabIndex={0}>
      {feed ? feed.items.length ? feed.items.map(row) : <p className="collection-discovery-message">Belum ada anime.</p> : errors[category] ? <div className="collection-discovery-message"><p role="status">{errors[category]}</p><button type="button" className="collection-discovery-retry" disabled={loading === category} onClick={() => setRetry(value => value + 1)}>Coba lagi</button></div>
        : <div className="collection-discovery-skeleton" role="status" aria-label="Memuat anime"><span className="site-sr-only">Memuat anime…</span>{[0, 1, 2, 3, 4].map(index => <div key={index} aria-hidden="true"><span /><span /></div>)}</div>}
    </div>
    {feed && <div className="collection-discovery-footer"><a className="collection-discovery-source" href={feed.source_url} target="_blank" rel="noopener noreferrer">{feed.source}<ArrowUpRight size={12} aria-hidden="true" /></a>{category !== "popular" && <Link className="collection-discovery-more" to={category === "upcoming" ? "/jelajahi/segera-tayang" : "/jelajahi/ongoing"}>{category === "upcoming" ? "Lihat semua" : "Lihat ongoing"}</Link>}</div>}
  </section>;
}
