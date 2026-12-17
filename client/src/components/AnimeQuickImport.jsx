import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Download, Search } from "lucide-react";
import AnimePoster from "./AnimePoster.jsx";
import useAnimeCollection from "../hooks/useAnimeCollection.js";
import { adminApi } from "../lib/adminApi.js";
import { normalizeTitle } from "../lib/searchTitles.js";

export default function AnimeQuickImport({ currentId, malId, sourceUrl, disabled, onApply, onDetach, onAuthError }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const pending = useRef(null);
  const { anime } = useAnimeCollection();
  useEffect(() => () => pending.current?.abort(), []);

  async function search(event) {
    event.preventDefault();
    if (disabled) return;
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    setLoading(true); setError(""); setNotice(""); setResults(null);
    try {
      const data = await adminApi(`/admin/anime-import?query=${encodeURIComponent(query.trim())}`, { signal: controller.signal });
      if (!Array.isArray(data.results)) throw new Error("Hasil pencarian tidak valid. Silakan coba lagi.");
      if (!controller.signal.aborted) setResults(data.results);
    } catch (error) {
      if (!controller.signal.aborted) {
        setError(error.message);
        if (error.status === 401 || error.status === 403) await onAuthError();
      }
    } finally { if (!controller.signal.aborted) setLoading(false); }
  }
  function apply(item) {
    onApply(item);
    setNotice(`Data “${item.title}” sudah mengisi form. Periksa detailnya, lalu simpan anime.${item.source_name === "AniList" ? " Skor MAL belum tersedia dari sumber cadangan; periksa atau isi sendiri jika perlu." : ""}`);
    setResults(null);
  }

  return <section className="jacob-quick-import" aria-labelledby="quick-import-title">
    <div className="jacob-section-heading"><h2 id="quick-import-title"><Download size={17} />Isi cepat data anime</h2><p>Cari judul atau tempel tautan MyAnimeList. Metadata akan mengisi form; rating Jacob, ulasan pribadi, dan link tontonan tetap terjaga.</p></div>
    <form onSubmit={search}><fieldset disabled={disabled} className="jacob-fields"><div className="jacob-import-search"><label className="site-sr-only" htmlFor="mal-import-query">Judul, ID, atau tautan MyAnimeList</label><input id="mal-import-query" value={query} maxLength={250} required placeholder="Contoh: Frieren atau https://myanimelist.net/anime/52991" onChange={event => { pending.current?.abort(); setQuery(event.target.value); setLoading(false); setResults(null); setError(""); }} /><button type="submit" className="jacob-button" disabled={loading || !query.trim()}><Search size={15} />{loading ? "Mencari…" : "Cari anime"}</button></div></fieldset></form>
    <p className="jacob-import-source">MyAnimeList melalui <a href="https://jikan.moe/" target="_blank" rel="noopener noreferrer">Jikan<ArrowUpRight size={11} /></a>, dengan <a href="https://anilist.co/" target="_blank" rel="noopener noreferrer">AniList<ArrowUpRight size={11} /></a> sebagai cadangan. Sinopsis mengikuti bahasa sumber.</p>
    {loading && <p className="jacob-import-message" role="status">Mengambil data anime…</p>}
    {error && <p className="jacob-notice jacob-notice--error" role="alert">{error}</p>}
    {notice && <p className="jacob-notice jacob-notice--success" role="status">{notice}</p>}
    {results?.length === 0 && <p className="jacob-import-message" role="status">Judul belum ditemukan. Coba kata kunci lain, tempel tautan MyAnimeList, atau isi form di bawah.</p>}
    {results?.length > 0 && <ul className="jacob-import-results" aria-label="Hasil pencarian MyAnimeList">{results.map(item => {
      const existing = anime.find(entry => String(entry.id) !== String(currentId) && (Number(entry.mal_id) === Number(item.mal_id) || normalizeTitle(entry.title) === normalizeTitle(item.title)));
      const season = item.selected_seasons?.[0];
      const details = [item.anime_type, season ? `${season.season} ${season.year}` : item.release_date?.slice(0, 4), item.total_episodes ? `${item.total_episodes} episode` : null, item.mal_score ? `MAL ${Number(item.mal_score).toFixed(2)}` : null].filter(Boolean);
      return <li key={item.mal_id}><AnimePoster src={item.image} title={`Poster ${item.title}`} /><div className="jacob-import-result-info"><strong>{item.title}</strong><span>{details.join(" · ") || "Detail belum lengkap di sumber"}</span><a href={item.source_url} target="_blank" rel="noopener noreferrer">Lihat di {item.source_name || "MyAnimeList"}<ArrowUpRight size={11} /></a>{existing && <span className="jacob-import-existing">Sudah ada di koleksi.</span>}</div>{existing ? <Link className="jacob-button" to={`/anime-edit/${existing.id}`}>Edit yang sudah ada</Link> : <button className="jacob-button" type="button" disabled={disabled} onClick={() => apply(item)}>Gunakan data</button>}</li>;
    })}</ul>}
    {malId && <div className="jacob-import-linked"><a href={sourceUrl || `https://myanimelist.net/anime/${malId}`} target="_blank" rel="noopener noreferrer">Sumber metadata: {sourceUrl?.startsWith("https://anilist.co/") ? "AniList" : "MyAnimeList"}<ArrowUpRight size={12} /></a><button type="button" disabled={disabled} onClick={() => { onDetach(); setNotice(""); }}>Lepas sumber</button></div>}
  </section>;
}
