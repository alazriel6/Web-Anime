import { Link, useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, ArrowUpRight } from "lucide-react";
import useExploreData from "../../hooks/useExploreData.js";
import useAnimeCollection from "../../hooks/useAnimeCollection.js";
import ExploreAnimeCard from "../common/ExploreAnimeCard.jsx";
import CollectionState from "../common/CollectionState.jsx";
import "../../styles/content.css";
import "../../styles/animeExplore.css";

export default function AnimeBrowse({ category }) {
  const [params, setParams] = useSearchParams();
  const requested = Number(params.get("page") || 1);
  const page = Number.isSafeInteger(requested) && requested > 0 && requested <= 200 ? requested : 1;
  const { data, loading, error, reload } = useExploreData(`/explore/anime?category=${category}&page=${page}`);
  const { anime: collection } = useAnimeCollection();
  const localIds = new Map(collection.filter(item => item.mal_id).map(item => [Number(item.mal_id), item.id]));
  const changePage = value => setParams({ page: String(value) }, { state: { scrollToTop: true } });
  return <main className="collection-page explore-page">
    <header className="collection-page-heading"><h1>{category === "ongoing" ? "Anime ongoing" : "Segera tayang"}</h1><nav className="explore-section-links" aria-label="Daftar anime"><Link to="/jadwal-tayang">Jadwal tayang</Link><Link to={category === "ongoing" ? "/segera-tayang" : "/ongoing"}>{category === "ongoing" ? "Segera tayang" : "Ongoing"}</Link></nav></header>
    {error && data && <p className="explore-update-notice">Daftar terbaru belum bisa dimuat. <button type="button" onClick={reload}>Coba lagi</button></p>}
    {!data && loading ? <div className="explore-grid" role="status" aria-label="Memuat daftar anime">{Array.from({ length: 24 }, (_, index) => <div key={index} className="explore-card explore-skeleton" aria-hidden="true"><div /><span /><span /></div>)}</div> : !data || !data.items.length ? <CollectionState error={error} onRetry={reload}><h2>Belum ada anime</h2><p>Daftar akan muncul saat tersedia.</p></CollectionState> : <>
      <div className="explore-list-heading"><span>{data.pagination.total ? `${data.pagination.total.toLocaleString("id-ID")} anime` : `${data.items.length} anime di halaman ini`}</span><a href={data.source_url} target="_blank" rel="noopener noreferrer">{data.source}<ArrowUpRight size={12} /></a></div>
      <div className="explore-grid">{data.items.map(item => <ExploreAnimeCard key={item.source_id} anime={item} localIds={localIds} source={data.source} />)}</div>
      <footer className="collection-pagination"><span>Halaman {page}</span><div><button type="button" className="site-icon-button" aria-label="Halaman sebelumnya" disabled={page === 1} onClick={() => changePage(page - 1)}><ChevronLeft size={16} /></button><button type="button" className="site-icon-button" aria-label="Halaman berikutnya" disabled={!data.pagination.has_next_page} onClick={() => changePage(page + 1)}><ChevronRight size={16} /></button></div></footer>
    </>}
  </main>;
}
