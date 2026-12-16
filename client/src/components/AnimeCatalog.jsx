import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Plus, Search, Pencil, Trash2, ChevronLeft, ChevronRight, X, BookOpen } from "lucide-react";
import { adminApi } from "../lib/adminApi.js";
import { useAdminAuth } from "../context/AdminAuthContext.jsx";
import AnimePoster from "./AnimePoster.jsx";
import { seasonCompare } from "../lib/anime.js";
import { WATCH_STATUSES } from "../lib/watchStatus.js";
import AnimeWatchStatus from "./AnimeWatchStatus.jsx";
import useAnimeCollection from "../hooks/useAnimeCollection.js";

const PAGE_SIZE = 12;

export default function AnimeCatalog() {
  const { checkAuth } = useAdminAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { anime, loading, error, reload } = useAnimeCollection();
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [query, setQuery] = useState("");
  const [season, setSeason] = useState("");
  const [watchStatus, setWatchStatus] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const dialog = useRef(null);
  const deleteTrigger = useRef(null);

  useEffect(() => {
    if (location.state?.notice) navigate(location.pathname, { replace: true, state: null });
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    if (target) dialog.current?.showModal();
    else if (dialog.current?.open) dialog.current.close();
  }, [target]);

  const seasons = [...new Set(anime.flatMap(item => item.seasons || []).filter(Boolean))].sort(seasonCompare);
  const filtered = anime.filter(item => item.title.toLowerCase().includes(query.trim().toLowerCase()) && (!season || item.seasons?.includes(season)) && (!watchStatus || (item.watch_status || "untracked") === watchStatus))
    .sort((a, b) => sort === "title" ? a.title.localeCompare(b.title) : sort === "score" ? Number(b.mal_score) - Number(a.mal_score) : Number(b.id) - Number(a.id));
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const visible = filtered.slice(start, start + PAGE_SIZE);

  function closeDelete() {
    if (deleting) return;
    setTarget(null);
    setDeleteError("");
  }

  async function handleDelete() {
    setDeleting(true);
    setDeleteError("");
    try {
      await adminApi(`/anime/${target.id}`, { method: "DELETE" });
      setNotice(`“${target.title}” berhasil dihapus.`);
      setTarget(null);
    } catch (err) {
      setDeleteError(err.message);
      if (err.status === 401 || err.status === 403) await checkAuth();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <header className="jacob-page-header">
        <div><span className="jacob-eyebrow">KOLEKSI</span><h1>Katalog anime <span className="jacob-count">{loading ? "—" : anime.length}</span></h1><p>Semua judul dalam satu tempat. Pilih anime untuk mengubah detailnya.</p></div>
        <Link to="/anime-insert" className="jacob-button jacob-button--primary"><Plus size={17} />Tambah anime</Link>
      </header>
      {notice && <div className="jacob-notice jacob-notice--success" role="status"><span>{notice}</span><button type="button" onClick={() => setNotice("")} aria-label="Tutup pemberitahuan"><X size={17} /></button></div>}
      <section className="jacob-catalog" aria-label="Daftar anime">
        <div className="jacob-toolbar">
          <div className="jacob-search"><Search size={18} aria-hidden="true" /><input aria-label="Cari judul anime" placeholder="Cari judul anime…" value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} />{query && <button type="button" aria-label="Bersihkan pencarian" onClick={() => { setQuery(""); setPage(1); }}><X size={16} /></button>}</div>
          <select aria-label="Filter musim" value={season} onChange={event => { setSeason(event.target.value); setPage(1); }}><option value="">Semua musim</option>{seasons.map(name => <option key={name}>{name}</option>)}</select>
          <select aria-label="Filter status tontonan" value={watchStatus} onChange={event => { setWatchStatus(event.target.value); setPage(1); }}><option value="">Semua status</option>{WATCH_STATUSES.map(status => <option key={status.value} value={status.value}>{status.label}</option>)}</select>
          <select aria-label="Urutkan anime" value={sort} onChange={event => { setSort(event.target.value); setPage(1); }}><option value="newest">Terbaru ditambahkan</option><option value="title">Judul A–Z</option><option value="score">Skor MAL tertinggi</option></select>
        </div>
        {loading ? <div className="jacob-empty" role="status">Memuat katalog anime…</div>
          : error ? <div className="jacob-empty" role="alert"><h2>Katalog belum dapat dimuat</h2><p>{error}</p><button className="jacob-button" onClick={reload}>Coba lagi</button></div>
          : filtered.length === 0 ? <div className="jacob-empty"><BookOpen size={30} /><h2>{anime.length ? "Anime tidak ditemukan" : "Katalog masih kosong"}</h2><p>{anime.length ? "Coba judul lain atau hapus filter yang digunakan." : "Tambahkan anime pertama ke koleksi kamu."}</p>{anime.length ? <button className="jacob-button" onClick={() => { setQuery(""); setSeason(""); setWatchStatus(""); setPage(1); }}>Reset pencarian</button> : <Link to="/anime-insert" className="jacob-button jacob-button--primary">Tambah anime</Link>}</div>
          : <>
            <div className="jacob-table-scroll" tabIndex={0} role="region" aria-label="Tabel katalog anime">
              <table className="jacob-table">
                <thead><tr><th scope="col">Anime</th><th scope="col">Tontonan Jacob</th><th scope="col">Musim rilis</th><th scope="col">Episode</th><th scope="col">Skor MAL</th><th scope="col" className="jacob-action-heading">Tindakan</th></tr></thead>
                <tbody>{visible.map(item => <tr key={item.id}>
                  <td><div className="jacob-anime-cell"><AnimePoster src={item.image} /><div><Link className="jacob-anime-title" to={`/anime-edit/${item.id}`}>{item.title}</Link><span className="jacob-anime-genres">{item.genres?.filter(Boolean).join(" · ") || "Belum ada genre"}</span></div></div></td>
                  <td><AnimeWatchStatus anime={item} compact showUntracked /></td>
                  <td><span className="jacob-season-label">{item.seasons?.filter(Boolean).join(", ") || "—"}</span></td>
                  <td className="jacob-data">{item.total_episodes ?? "—"}</td>
                  <td className="jacob-data jacob-score">{Number(item.mal_score) > 0 ? Number(item.mal_score).toFixed(2) : "—"}</td>
                  <td><div className="jacob-row-actions"><Link to={`/anime-edit/${item.id}`} className="jacob-icon-button" aria-label={`Edit ${item.title}`} title="Edit anime"><Pencil size={16} /></Link><button type="button" className="jacob-icon-button jacob-icon-button--danger" aria-label={`Hapus ${item.title}`} title="Hapus anime" onClick={event => { deleteTrigger.current = event.currentTarget; setDeleteError(""); setTarget(item); }}><Trash2 size={16} /></button></div></td>
                </tr>)}</tbody>
              </table>
            </div>
            <footer className="jacob-pagination"><span>Menampilkan {start + 1}–{Math.min(start + PAGE_SIZE, filtered.length)} dari {filtered.length} anime</span><div><button className="jacob-icon-button" aria-label="Halaman sebelumnya" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}><ChevronLeft size={17} /></button><span>{currentPage} / {pages}</span><button className="jacob-icon-button" aria-label="Halaman berikutnya" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)}><ChevronRight size={17} /></button></div></footer>
          </>}
      </section>
      <p className="jacob-catalog-hint">Perubahan pada katalog juga tampil di website publik.</p>
      <dialog ref={dialog} className="jacob-dialog" aria-labelledby="delete-title" aria-describedby="delete-description" onCancel={event => { event.preventDefault(); closeDelete(); }} onClose={() => deleteTrigger.current?.focus()}>
        <div className="jacob-dialog-symbol"><Trash2 size={22} /></div>
        <h2 id="delete-title">Hapus anime ini?</h2>
        <p id="delete-description"><strong>{target?.title}</strong> akan dihapus beserta genre, musim, progres tontonan, dan ulasan Jacob. Tindakan ini tidak dapat dibatalkan.</p>
        {deleteError && <div className="jacob-notice jacob-notice--error" role="alert">{deleteError}</div>}
        <div className="jacob-dialog-actions"><button type="button" className="jacob-button" autoFocus disabled={deleting} onClick={closeDelete}>Batal</button><button type="button" className="jacob-button jacob-button--danger" disabled={deleting} onClick={handleDelete}>{deleting ? "Menghapus…" : "Hapus anime"}</button></div>
      </dialog>
    </>
  );
}
