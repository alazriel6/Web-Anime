import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Plus, Save, X } from "lucide-react";
import { adminApi } from "../lib/adminApi.js";
import { saveAnimeWithVerifiedBanners } from "../lib/saveAnime.js";
import { useAdminAuth } from "../context/AdminAuthContext.jsx";
import AdminLayout from "./AdminLayout.jsx";
import AnimePoster from "./AnimePoster.jsx";
import BannerImagePreview from "./BannerImagePreview.jsx";
import AnimeQuickImport from "./AnimeQuickImport.jsx";
import { WATCH_STATUSES } from "../lib/watchStatus.js";
import { normalizeTitle } from "../lib/searchTitles.js";
import useAnimeCollection from "../hooks/useAnimeCollection.js";
import "../styles/animeInsertForm.css";

const DEFAULT_GENRES = ["Action", "Adventure", "Comedy", "Drama", "Fantasy", "Romance", "Sci-Fi", "Mystery", "Thriller", "Horror", "Supernatural", "School", "Shounen", "Shoujo", "Seinen", "Josei", "Isekai", "Historical", "Military", "Sports", "Music", "Slice of Life", "Mecha", "Psychological", "Ecchi"];
const SEASONS = ["Winter", "Spring", "Summer", "Fall"];
const emptyForm = () => ({
  title: "", image: "", release_date: new Date().toLocaleDateString("en-CA"),
  rating: "", mal_score: "", total_episodes: "", note: "", url: "",
  selected_genres: [], selected_seasons: [],
  watch_status: "untracked", watched_episodes: 0, synopsis: "", jacob_review: "", review_spoiler: false,
  studio: "", anime_type: "", duration_minutes: "", trailer_url: "", featured: false, banner_image: "",
  banner_position_x: 50, banner_position_y: 50, banner_zoom: 1,
  detail_banner_image: "", detail_banner_position_x: 50, detail_banner_position_y: 50, detail_banner_zoom: 1,
  mal_id: null, metadata_source_url: "",
});

export default function AnimeInsertForm() {
  const { id } = useParams();
  // Remount when navigating between two records or from edit to add.
  return <AdminLayout><AnimeEditor key={id || "new"} id={id} /></AdminLayout>;
}

function AnimeEditor({ id }) {
  const editing = Boolean(id);
  const navigate = useNavigate();
  const { checkAuth } = useAdminAuth();
  const { reload: reloadCollection } = useAnimeCollection();
  const [form, setForm] = useState(emptyForm);
  const [genres, setGenres] = useState(DEFAULT_GENRES);
  const [genreInput, setGenreInput] = useState("");
  const [season, setSeason] = useState("Winter");
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (signal) => {
    setLoading(true);
    setLoadError("");
    try {
      const [options, anime] = await Promise.all([
        adminApi("/genres", { signal }),
        id ? adminApi(`/anime/${id}`, { signal }) : Promise.resolve(null),
      ]);
      if (signal?.aborted) return;
      setGenres([...new Set([...DEFAULT_GENRES, ...options.map(item => item.name), ...(anime?.genres || []).filter(Boolean)])].sort((a, b) => a.localeCompare(b)));
      if (anime) setForm({
        title: anime.title, image: anime.image || "", release_date: anime.release_date?.slice(0, 10) || "",
        rating: anime.rating ?? "", mal_score: anime.mal_score ?? "", total_episodes: anime.total_episodes ?? "",
        note: anime.note || "", url: anime.url || "", selected_genres: anime.genres?.filter(Boolean) || [],
        selected_seasons: anime.selected_seasons || [],
        watch_status: anime.watch_status || "untracked", watched_episodes: anime.watched_episodes ?? 0,
        synopsis: anime.synopsis || "", jacob_review: anime.jacob_review || "", review_spoiler: Boolean(anime.review_spoiler),
        studio: anime.studio || "", anime_type: anime.anime_type || "", duration_minutes: anime.duration_minutes ?? "", trailer_url: anime.trailer_url || "",
        featured: Boolean(anime.featured), banner_image: anime.banner_image || "",
        banner_position_x: Number(anime.banner_position_x ?? 50), banner_position_y: Number(anime.banner_position_y ?? 50), banner_zoom: Number(anime.banner_zoom ?? 1),
        detail_banner_image: anime.detail_banner_image || "", detail_banner_position_x: Number(anime.detail_banner_position_x ?? 50), detail_banner_position_y: Number(anime.detail_banner_position_y ?? 50), detail_banner_zoom: Number(anime.detail_banner_zoom ?? 1),
        mal_id: anime.mal_id ?? null,
        metadata_source_url: anime.metadata_source_url || "",
      });
    } catch (err) {
      if (!signal?.aborted) {
        setLoadError(err.message);
        if (err.status === 401 || err.status === 403) await checkAuth();
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [id, checkAuth]);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const change = event => {
    const { name, value } = event.target;
    setForm(previous => {
      const next = { ...previous, [name]: value };
      if (name === "watch_status") {
        if (["untracked", "plan_to_watch"].includes(value)) next.watched_episodes = 0;
        else if (value === "completed" && Number(previous.total_episodes) > 0) next.watched_episodes = previous.total_episodes;
      }
      if (name === "total_episodes" && previous.watch_status === "completed" && Number(value) > 0) next.watched_episodes = value;
      return next;
    });
  };
  function toggleGenre(name) {
    setForm(previous => ({ ...previous, selected_genres: previous.selected_genres.includes(name)
      ? previous.selected_genres.filter(item => item !== name) : [...previous.selected_genres, name] }));
  }
  function applyImport(data) {
    const fields = ["mal_id", "title", "image", "release_date", "total_episodes", "mal_score", "synopsis", "selected_genres", "selected_seasons", "studio", "anime_type", "duration_minutes", "trailer_url"];
    const values = { ...Object.fromEntries(fields.map(field => [field, data[field]])), metadata_source_url: data.source_url || "" };
    setForm(previous => {
      const next = { ...previous, ...values };
      if (data.mal_score === "" && (Number(previous.mal_id) === Number(data.mal_id) || normalizeTitle(previous.title) === normalizeTitle(data.title))) next.mal_score = previous.mal_score;
      if (previous.watch_status === "completed" && Number(next.total_episodes) > 0) next.watched_episodes = next.total_episodes;
      return next;
    });
    setGenres(previous => [...new Set([...previous, ...data.selected_genres])].sort((a, b) => a.localeCompare(b)));
    setError("");
  }
  function addGenre() {
    const clean = genreInput.trim();
    if (!clean) return;
    const name = genres.find(item => item.toLowerCase() === clean.toLowerCase()) || clean;
    setGenres(previous => [...new Set([...previous, name])].sort((a, b) => a.localeCompare(b)));
    setForm(previous => ({ ...previous, selected_genres: [...new Set([...previous.selected_genres, name])] }));
    setGenreInput("");
  }
  function addSeason() {
    if (!/^\d{4}$/.test(year) || Number(year) < 1900 || Number(year) > 2100) {
      setError("Tahun musim harus di antara 1900 dan 2100.");
      return;
    }
    setError("");
    setForm(previous => ({ ...previous, selected_seasons: previous.selected_seasons.some(item => item.season === season && Number(item.year) === Number(year))
      ? previous.selected_seasons : [...previous.selected_seasons, { season, year: Number(year) }] }));
  }

  async function submit(event) {
    event.preventDefault();
    if (!form.title.trim()) { setError("Judul anime wajib diisi."); return; }
    setSaving(true);
    setError("");
    try {
      await saveAnimeWithVerifiedBanners(editing ? `/anime/${id}` : "/anime", editing ? "PUT" : "POST", { ...form, title: form.title.trim(), image: form.image.trim(), url: form.url.trim() });
      await reloadCollection();
      navigate("/jacob", { replace: true, state: { notice: `“${form.title.trim()}” berhasil ${editing ? "diperbarui" : "ditambahkan"}.` } });
    } catch (err) {
      setError(err.message);
      if (err.status === 401 || err.status === 403) await checkAuth();
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="jacob-empty" role="status">Memuat {editing ? "detail anime" : "form anime"}…</div>;
  if (loadError) return <div className="jacob-empty" role="alert"><h1>Form belum dapat dimuat</h1><p>{loadError}</p><div className="jacob-inline-actions"><Link className="jacob-button" to="/jacob">Kembali ke katalog</Link><button className="jacob-button" onClick={() => load()}>Coba lagi</button></div></div>;

  return (
    <>
      <Link className="jacob-back-link" to="/jacob"><ArrowLeft size={16} />Katalog anime</Link>
      <header className="jacob-page-header jacob-editor-header"><div><span className="jacob-eyebrow">{editing ? "EDIT KOLEKSI" : "JUDUL BARU"}</span><h1>{editing ? "Edit anime" : "Tambah anime"}</h1><p>{editing ? `Perbarui detail ${form.title}.` : "Lengkapi detail anime yang ingin ditambahkan ke katalog."}</p></div><span className="jacob-required-note">* Wajib diisi</span></header>
      <AnimeQuickImport currentId={id} malId={form.mal_id} sourceUrl={form.metadata_source_url} disabled={saving} onApply={applyImport} onDetach={() => setForm(previous => ({ ...previous, mal_id: null, metadata_source_url: "" }))} onAuthError={checkAuth} />
      <form className="jacob-editor" onSubmit={submit}>
        <fieldset disabled={saving} className="jacob-fields">
          <div className="jacob-editor-grid">
            <div className="jacob-editor-sections">
              <section className="jacob-form-section" aria-labelledby="anime-info-title">
                <div className="jacob-section-heading"><h2 id="anime-info-title">Informasi anime</h2><p>Judul dan detail yang tampil di katalog.</p></div>
                <div className="jacob-form-grid">
                  <div className="jacob-field jacob-field--wide"><label htmlFor="title">Judul anime *</label><input id="title" name="title" value={form.title} onChange={change} placeholder="Contoh: Sousou no Frieren" required maxLength={500} /></div>
                  <div className="jacob-field"><label htmlFor="release_date">Tanggal rilis *</label><input id="release_date" type="date" name="release_date" value={form.release_date} onChange={change} required /></div>
                  <div className="jacob-field"><label htmlFor="total_episodes">Jumlah episode</label><input id="total_episodes" type="number" name="total_episodes" min="0" step="1" value={form.total_episodes} onChange={change} placeholder="Contoh: 24" /></div>
                  <div className="jacob-field"><label htmlFor="studio">Studio</label><input id="studio" name="studio" value={form.studio} onChange={change} maxLength={200} placeholder="Contoh: Madhouse" /></div>
                  <div className="jacob-field"><label htmlFor="anime_type">Format anime</label><select id="anime_type" name="anime_type" value={form.anime_type} onChange={change}><option value="">Belum dicatat</option>{["TV", "Movie", "OVA", "ONA", "Special"].map(type => <option key={type}>{type}</option>)}</select></div>
                  <div className="jacob-field"><label htmlFor="duration_minutes">Durasi <span>menit / episode atau film</span></label><input id="duration_minutes" type="number" name="duration_minutes" min="1" max="600" step="1" value={form.duration_minutes} onChange={change} placeholder="Contoh: 24" /></div>
                  <div className="jacob-field"><label htmlFor="rating">Rating admin <span>/ 10</span></label><input id="rating" type="number" name="rating" min="0" max="10" step="0.1" value={form.rating} onChange={change} placeholder="Belum dinilai" /></div>
                  <div className="jacob-field"><label htmlFor="mal_score">Skor MyAnimeList <span>/ 10</span></label><input id="mal_score" type="number" name="mal_score" min="0" max="10" step="0.01" value={form.mal_score} onChange={change} placeholder="Contoh: 8.45" /></div>
                  <div className="jacob-field jacob-field--wide"><label htmlFor="url">Link streaming / download</label><input id="url" type="url" name="url" value={form.url} onChange={change} placeholder="https://…" /></div>
                  <div className="jacob-field jacob-field--wide"><label htmlFor="trailer_url">Link trailer</label><input id="trailer_url" type="url" name="trailer_url" value={form.trailer_url} onChange={change} maxLength={4000} placeholder="https://www.youtube.com/watch?v=…" /></div>
                  <div className="jacob-field jacob-field--wide"><label htmlFor="note">Catatan singkat</label><textarea id="note" name="note" value={form.note} onChange={change} maxLength={10000} rows={3} placeholder="Catatan singkat yang tampil di kartu anime." /></div>
                  <div className="jacob-field jacob-field--wide"><label htmlFor="synopsis">Sinopsis</label><textarea id="synopsis" name="synopsis" value={form.synopsis} onChange={change} maxLength={20000} rows={6} placeholder="Ceritakan premis anime tanpa membocorkan bagian penting." /></div>
                </div>
              </section>
              <section className="jacob-form-section" aria-labelledby="anime-banner-title">
                <div className="jacob-section-heading"><h2 id="anime-banner-title">Banner beranda</h2><p>Atur gambar dan posisi untuk sorotan di halaman beranda.</p></div>
                <label className="jacob-spoiler-option"><input type="checkbox" checked={form.featured} onChange={event => setForm(previous => ({ ...previous, featured: event.target.checked }))} />Tampilkan anime di banner beranda</label>
                <div className="jacob-field jacob-banner-field"><label htmlFor="banner_image">Gambar banner beranda</label><input id="banner_image" name="banner_image" value={form.banner_image} onChange={change} maxLength={4000} placeholder="/gambar/banner-anime.jpg atau https://…" aria-describedby="banner-image-help" /><small id="banner-image-help">Untuk Full HD, gunakan gambar asli 1920 × 1080 piksel atau lebih besar. Jika kosong, banner memakai gambar bawaan yang tersedia atau poster anime.</small></div>
                <BannerImagePreview key={`${form.banner_image.trim()}|${form.image}|${form.title}`} anime={form} disabled={saving} onChange={values => setForm(previous => ({ ...previous, ...values }))} />
              </section>
              <section className="jacob-form-section" aria-labelledby="anime-detail-banner-title">
                <div className="jacob-section-heading"><h2 id="anime-detail-banner-title">Banner detail anime</h2><p>Gambar header untuk halaman detail anime, dengan posisi dan pembesaran tersendiri.</p></div>
                <div className="jacob-field"><label htmlFor="detail_banner_image">Gambar banner detail</label><input id="detail_banner_image" name="detail_banner_image" value={form.detail_banner_image} onChange={change} maxLength={4000} placeholder="/gambar/detail-anime.jpg atau https://…" aria-describedby="detail-banner-help" /><small id="detail-banner-help">Pilih gambar horizontal yang lebar. Jika kosong, detail memakai gambar bawaan atau latar lembut dari poster.</small></div>
                <BannerImagePreview key={`detail|${form.detail_banner_image.trim()}|${form.image}|${form.title}`} anime={form} variant="detail" disabled={saving} onChange={values => setForm(previous => ({ ...previous, ...values }))} />
              </section>
              <section className="jacob-form-section" aria-labelledby="anime-watch-title">
                <div className="jacob-section-heading"><h2 id="anime-watch-title">Tontonan Jacob</h2><p>Status dan progres ini dapat dibaca oleh pengunjung.</p></div>
                <div className="jacob-form-grid">
                  <div className="jacob-field"><label htmlFor="watch_status">Status tontonan</label><select id="watch_status" name="watch_status" value={form.watch_status} onChange={change}>{WATCH_STATUSES.map(status => <option key={status.value} value={status.value}>{status.label}</option>)}</select></div>
                  <div className="jacob-field"><label htmlFor="watched_episodes">Episode yang ditonton</label><input id="watched_episodes" name="watched_episodes" type="number" min="0" max={Number(form.total_episodes) > 0 ? form.total_episodes : undefined} step="1" value={form.watched_episodes} onChange={change} required disabled={["untracked", "plan_to_watch"].includes(form.watch_status) || form.watch_status === "completed" && Number(form.total_episodes) > 0} /><small>{form.watch_status === "completed" && Number(form.total_episodes) > 0 ? "Progres selesai mengikuti jumlah episode anime." : "Jumlah episode yang sudah ditonton Jacob."}</small></div>
                </div>
              </section>
              <section className="jacob-form-section" aria-labelledby="anime-review-title">
                <div className="jacob-section-heading"><h2 id="anime-review-title">Ulasan Jacob</h2><p>Tulis hal yang menarik, kekurangannya, dan siapa yang mungkin menyukai anime ini.</p></div>
                <div className="jacob-field"><label htmlFor="jacob_review">Ulasan pribadi</label><textarea id="jacob_review" name="jacob_review" value={form.jacob_review} onChange={change} rows={7} maxLength={10000} placeholder="Apa pendapatmu setelah menontonnya?" /></div>
                <label className="jacob-spoiler-option"><input type="checkbox" checked={form.review_spoiler} onChange={event => setForm(previous => ({ ...previous, review_spoiler: event.target.checked }))} />Ulasan mengandung spoiler</label><p className="jacob-review-help">Ulasan dengan spoiler ditutup sampai pengunjung memilih untuk membukanya.</p>
              </section>
              <section className="jacob-form-section" aria-labelledby="anime-genre-title">
                <div className="jacob-section-heading"><h2 id="anime-genre-title">Genre <span>{form.selected_genres.length} dipilih</span></h2><p>Pilih semua genre yang sesuai.</p></div>
                <div className="jacob-genre-options">{genres.map(name => <label key={name} className="jacob-genre-option"><input type="checkbox" checked={form.selected_genres.includes(name)} onChange={() => toggleGenre(name)} /><span>{name}</span></label>)}</div>
                <div className="jacob-add-genre"><label htmlFor="new-genre">Genre belum tersedia?</label><div className="jacob-inline-actions"><input id="new-genre" value={genreInput} maxLength={100} placeholder="Nama genre baru" onChange={event => setGenreInput(event.target.value)} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); addGenre(); } }} /><button className="jacob-button" type="button" onClick={addGenre} disabled={!genreInput.trim()}><Plus size={16} />Tambah</button></div></div>
              </section>
              <section className="jacob-form-section" aria-labelledby="anime-season-title">
                <div className="jacob-section-heading"><h2 id="anime-season-title">Musim rilis</h2><p>Tambahkan satu atau beberapa musim penayangan.</p></div>
                <div className="jacob-season-picker"><div className="jacob-field"><label htmlFor="season">Musim</label><select id="season" value={season} onChange={event => setSeason(event.target.value)}>{SEASONS.map(name => <option key={name}>{name}</option>)}</select></div><div className="jacob-field"><label htmlFor="year">Tahun</label><input id="year" type="number" min="1900" max="2100" value={year} onChange={event => setYear(event.target.value)} /></div><button type="button" className="jacob-button" onClick={addSeason}><Plus size={16} />Tambahkan</button></div>
                <div className="jacob-selected-seasons">{form.selected_seasons.length ? form.selected_seasons.map(item => <span key={`${item.season}-${item.year}`}>{item.season} {item.year}<button type="button" aria-label={`Hapus musim ${item.season} ${item.year}`} onClick={() => setForm(previous => ({ ...previous, selected_seasons: previous.selected_seasons.filter(entry => entry !== item) }))}><X size={14} /></button></span>) : <p>Belum ada musim yang dipilih.</p>}</div>
              </section>
            </div>
            <aside className="jacob-form-section jacob-cover-section" aria-labelledby="anime-cover-title">
              <div className="jacob-section-heading"><h2 id="anime-cover-title">Poster anime</h2></div>
              <AnimePoster src={form.image} title={form.title ? `Poster ${form.title}` : "Pratinjau poster"} className="jacob-poster--preview" />
              <div className="jacob-field"><label htmlFor="image">Path atau URL gambar</label><input id="image" name="image" value={form.image} onChange={change} placeholder="/gambar/SousounoFrieren.jpg" aria-describedby="image-help" /><small id="image-help">Gunakan gambar dari folder /gambar atau alamat gambar lengkap.</small></div>
            </aside>
          </div>
          <div className="jacob-editor-footer">{error && <div className="jacob-notice jacob-notice--error" role="alert">{error}</div>}<div className="jacob-editor-footer-actions"><span>{editing ? "Perubahan disimpan setelah kamu menekan tombol simpan." : "Periksa detail anime sebelum menyimpan."}</span><div className="jacob-inline-actions"><Link to="/jacob" className={`jacob-button ${saving ? "jacob-disabled-link" : ""}`} aria-disabled={saving} onClick={event => { if (saving) event.preventDefault(); }}>Batal</Link><button type="submit" className="jacob-button jacob-button--primary" disabled={saving}><Save size={16} />{saving ? "Menyimpan…" : editing ? "Simpan perubahan" : "Simpan anime"}</button></div></div></div>
        </fieldset>
      </form>
    </>
  );
}
