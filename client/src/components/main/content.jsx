import { useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, LayoutGrid, List, LockKeyhole, X } from "lucide-react";
import useAnimeCollection from "../../hooks/useAnimeCollection.js";
import { useAdminAuth } from "../../context/AdminAuthContext.jsx";
import { matchesAnimeTitle } from "../../lib/searchTitles.js";
import { getWatchStatus } from "../../lib/watchStatus.js";
import { AnimeListCard, AnimePosterCard } from "../AnimeCollectionCards.jsx";
import CollectionSidebar from "../common/CollectionSidebar.jsx";
import CollectionState from "../common/CollectionState.jsx";
import AnimeSpotlight from "../common/AnimeSpotlight.jsx";
import "../../styles/content.css";

const VIEW_STORAGE_KEY = "jacob-anime-view";
function savedView() {
  try { return localStorage.getItem(VIEW_STORAGE_KEY) === "grid" ? "grid" : "list"; }
  catch { return "list"; }
}

export default function Content() {
  const { anime, loading, error, reload } = useAnimeCollection();
  const { isAdmin } = useAdminAuth();
  const [view, setView] = useState(savedView);
  const [params, setParams] = useSearchParams();
  const { pathname } = useLocation();
  const query = params.get("query") || "";
  const sort = params.get("sort") || "default";
  const pageSize = view === "grid" ? 12 : 10;
  const update = (values, resetPage = true) => {
    const next = new URLSearchParams(params);
    if (resetPage) next.delete("page");
    Object.entries(values).forEach(([key, value]) => value ? next.set(key, value) : next.delete(key));
    setParams(next);
  };
  function changeView(nextView) {
    if (view === nextView) return;
    setView(nextView);
    try { localStorage.setItem(VIEW_STORAGE_KEY, nextView); } catch { /* The toggle still works if storage is unavailable. */ }
    if (params.has("page")) {
      const next = new URLSearchParams(params);
      next.delete("page");
      setParams(next, { replace: true });
    }
  }
  const filtered = anime.filter(item => matchesAnimeTitle(item.title, query)
    && (!params.get("season") || item.seasons?.includes(params.get("season")))
    && (!params.get("genre") || item.genres?.includes(params.get("genre")))
    && (!params.get("status") || (item.watch_status || "untracked") === params.get("status"))
    && (!params.get("tahun") || item.release_date?.startsWith(params.get("tahun"))))
    .sort((a, b) => sort === "rating" ? Number(b.rating) - Number(a.rating)
      : sort === "mal" ? Number(b.mal_score) - Number(a.mal_score)
      : sort === "year" ? (b.release_date || "").localeCompare(a.release_date || "")
      : sort === "title" ? a.title.localeCompare(b.title)
      : sort === "popular" ? Number(b.click_count) - Number(a.click_count) : Number(a.id) - Number(b.id));
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const rawPage = Number(params.get("page"));
  const page = Math.min(pages, Math.max(1, Number.isSafeInteger(rawPage) ? rawPage : 1));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
  const activeFilters = ["query", "genre", "season", "tahun", "status"].filter(key => params.get(key));
  const Card = view === "grid" ? AnimePosterCard : AnimeListCard;

  return (
    <main className="collection-page">
      {pathname === "/" && activeFilters.length === 0 && !error && <AnimeSpotlight anime={anime} loading={loading} />}
      <header className="collection-page-heading">
        <div><span className="site-eyebrow">ANIME LIST BY JACOB</span><h1>{query ? `Hasil pencarian “${query}”` : "Koleksi anime"}</h1><p>Temukan tontonan berikutnya dari koleksi dan catatan Jacob.</p></div>
        {isAdmin && <Link className="site-button" to="/jacob" title="Khusus admin"><LockKeyhole size={15} />Kelola koleksi<span className="site-admin-badge">Admin</span></Link>}
      </header>
      <div className="collection-layout">
        <section className="collection-main" aria-label="Koleksi anime">
          <div className="collection-list-toolbar">
            <span><strong>{loading ? "—" : filtered.length}</strong> anime {activeFilters.length ? "ditemukan" : "dalam koleksi"}</span>
            <div className="collection-toolbar-actions">
              <div className="collection-sort-control"><label htmlFor="sort-anime">Urutkan</label><select id="sort-anime" value={sort} onChange={event => update({ sort: event.target.value })}><option value="default">Urutan koleksi</option><option value="rating">Rating admin</option><option value="mal">Skor MAL</option><option value="popular">Paling populer</option><option value="year">Rilis terbaru</option><option value="title">Judul A–Z</option></select></div>
              <div className="collection-view-toggle" role="group" aria-label="Tampilan koleksi"><button type="button" aria-label="Tampilan daftar" aria-pressed={view === "list"} onClick={() => changeView("list")}><List size={16} />Daftar</button><button type="button" aria-label="Tampilan grid poster" aria-pressed={view === "grid"} onClick={() => changeView("grid")}><LayoutGrid size={15} />Poster</button></div>
            </div>
          </div>
          {activeFilters.length > 0 && <div className="collection-active-filters">{activeFilters.map(key => <button type="button" key={key} onClick={() => update({ [key]: "" })}>{key === "status" ? getWatchStatus(params.get(key)).label : params.get(key)}<X size={12} aria-label="Hapus filter" /></button>)}<button type="button" className="collection-clear-all" onClick={() => setParams({})}>Reset semua</button></div>}
          {loading || error || filtered.length === 0 ? <CollectionState loading={loading} error={error} onRetry={reload}><h2>{anime.length ? "Tidak ada anime yang cocok" : "Koleksi masih kosong"}</h2><p>{anime.length ? "Coba kata kunci lain atau sesuaikan filter pencarian." : "Anime yang ditambahkan akan tampil di sini."}</p>{activeFilters.length > 0 && <button className="site-button" onClick={() => setParams({})}>Reset pencarian</button>}</CollectionState> : <>
            <div className={view === "grid" ? "collection-poster-grid" : "collection-anime-list"}>{visible.map(item => <Card key={item.id} anime={item} isAdmin={isAdmin} />)}</div>
            <footer className="collection-pagination"><span>Menampilkan {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filtered.length)} dari {filtered.length}</span><div><button type="button" className="site-icon-button" disabled={page === 1} onClick={() => update({ page: page - 1 }, false)} aria-label="Halaman sebelumnya"><ChevronLeft size={16} /></button><span>Halaman {page} / {pages}</span><button type="button" className="site-icon-button" disabled={page === pages} onClick={() => update({ page: page + 1 }, false)} aria-label="Halaman berikutnya"><ChevronRight size={16} /></button></div></footer>
          </>}
        </section>
        <CollectionSidebar anime={anime} params={params} onFilter={update} />
      </div>
    </main>
  );
}
