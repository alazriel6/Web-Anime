import { useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowUpRight, Search } from "lucide-react";
import useExploreData from "../../hooks/useExploreData.js";
import useAnimeCollection from "../../hooks/useAnimeCollection.js";
import { WEEKDAYS, todayInJakarta } from "../../lib/exploreAnime.js";
import { matchesAnimeTitle } from "../../lib/searchTitles.js";
import ExploreAnimeCard from "../common/ExploreAnimeCard.jsx";
import CollectionState from "../common/CollectionState.jsx";
import "../../styles/content.css";
import "../../styles/animeExplore.css";

export default function AnimeSchedule() {
  const { data, loading, error, reload } = useExploreData("/explore/schedule");
  const { anime: collection } = useAnimeCollection();
  const [params, setParams] = useSearchParams();
  const days = [...WEEKDAYS, ...(data?.items.some(item => item.day_index == null) ? ["Belum terjadwal"] : [])];
  const raw = Number(params.get("hari") ?? todayInJakarta());
  const day = Number.isInteger(raw) && raw >= 0 && raw < days.length ? raw : todayInJakarta();
  const [search, setSearch] = useState("");
  const buttons = useRef([]);
  const localIds = new Map(collection.filter(item => item.mal_id).map(item => [Number(item.mal_id), item.id]));
  const items = (data?.items || []).filter(item => (day === 7 ? item.day_index == null : item.day_index === day) && matchesAnimeTitle(item.title, search)).sort((a, b) => (a.airing_at || Infinity) - (b.airing_at || Infinity));
  const date = data?.week_start ? new Date(`${data.week_start}T00:00:00+07:00`) : null;
  const range = date ? new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).formatRange(date, new Date(date.getTime() + 6 * 86400000)) : "";
  return <main className="collection-page explore-page">
    <header className="collection-page-heading"><div><h1>Jadwal tayang</h1>{range && <p className="explore-week">{range} · WIB</p>}</div><nav className="explore-section-links" aria-label="Daftar anime"><Link to="/ongoing">Ongoing</Link><Link to="/segera-tayang">Segera tayang</Link></nav></header>
    <div className="explore-days" role="tablist" aria-label="Hari tayang">{days.map((name, index) => <button key={name} ref={element => { buttons.current[index] = element; }} type="button" role="tab" id={`schedule-day-${index}`} aria-selected={day === index} aria-controls="schedule-results" tabIndex={day === index ? 0 : -1} onClick={() => setParams({ hari: String(index) })} onKeyDown={event => {
      let next;
      if (event.key === "ArrowRight") next = (index + 1) % days.length;
      else if (event.key === "ArrowLeft") next = (index + days.length - 1) % days.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = days.length - 1;
      else return;
      event.preventDefault(); setParams({ hari: String(next) }); buttons.current[next]?.focus();
    }}>{name}</button>)}</div>
    <section id="schedule-results" role="tabpanel" aria-labelledby={`schedule-day-${day}`}>
      <div className="explore-schedule-toolbar"><span>{loading && !data ? "Memuat jadwal…" : `${items.length} jadwal`}</span><label className="explore-schedule-search"><Search size={15} aria-hidden="true" /><input type="search" aria-label="Cari judul di jadwal" placeholder="Cari judul…" value={search} onChange={event => setSearch(event.target.value)} /></label></div>
      {error && data && <p className="explore-update-notice">Jadwal terbaru belum bisa dimuat. <button type="button" onClick={reload}>Coba lagi</button></p>}
      {!data && loading ? <div className="explore-schedule-grid" role="status" aria-label="Memuat jadwal anime">{Array.from({ length: 9 }, (_, index) => <div key={index} className="explore-schedule-skeleton" aria-hidden="true" />)}</div> : !data ? <CollectionState error={error} onRetry={reload} /> : items.length ? <div className="explore-schedule-grid">{items.map(item => <ExploreAnimeCard key={`${item.source_id}:${item.airing_at}:${item.airing_episode}`} anime={item} localIds={localIds} source={data.source} schedule />)}</div> : <CollectionState><h2>{search ? "Anime tidak ditemukan" : "Belum ada jadwal"}</h2><p>{search ? "Coba judul lain." : "Coba lihat hari lainnya."}</p></CollectionState>}
    </section>
    {data && <a className="explore-source" href={data.source_url} target="_blank" rel="noopener noreferrer">{data.source}<ArrowUpRight size={12} /></a>}
  </main>;
}
