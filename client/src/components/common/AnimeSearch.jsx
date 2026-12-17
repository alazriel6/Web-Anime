import { formatAnimeTitle } from "../../lib/displayTitle.js";
import { useEffect, useId, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Search } from "lucide-react";
import useAnimeCollection from "../../hooks/useAnimeCollection.js";
import { getTitleSuggestions, normalizeTitle } from "../../lib/searchTitles.js";
import AnimePoster from "../AnimePoster.jsx";

export default function AnimeSearch({ onNavigate }) {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const { anime: catalog, loading, error, reload } = useAnimeCollection();
  const input = useRef(null);
  const root = useRef(null);
  const listId = useId();
  const navigate = useNavigate();
  const location = useLocation();
  const canSuggest = normalizeTitle(query).length >= 2;
  const showPanel = expanded && canSuggest;
  const results = getTitleSuggestions(catalog, query);
  const active = showPanel && !loading && !error ? results[activeIndex] : null;

  useEffect(() => {
    setExpanded(false);
    setActiveIndex(-1);
  }, [location.key]);

  useEffect(() => {
    function focusSearch(event) {
      if (event.key !== "/" || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="combobox"]')) return;
      event.preventDefault();
      input.current?.focus();
    }
    function dismiss(event) {
      if (!root.current?.contains(event.target)) setExpanded(false);
    }
    document.addEventListener("keydown", focusSearch);
    document.addEventListener("pointerdown", dismiss);
    return () => {
      document.removeEventListener("keydown", focusSearch);
      document.removeEventListener("pointerdown", dismiss);
    };
  }, []);

  useEffect(() => {
    if (!active) return;
    const list = document.getElementById(listId);
    const option = document.getElementById(`${listId}-${activeIndex}`);
    if (!list || !option) return;
    const container = list.getBoundingClientRect();
    const item = option.getBoundingClientRect();
    if (item.top < container.top) list.scrollTop += item.top - container.top;
    else if (item.bottom > container.bottom) list.scrollTop += item.bottom - container.bottom;
  }, [active, activeIndex, listId]);

  function close() { setExpanded(false); setActiveIndex(-1); }
  function search(event) {
    event.preventDefault();
    navigate(query.trim() ? `/search?query=${encodeURIComponent(query.trim())}` : "/");
    close();
    input.current?.blur();
    onNavigate?.();
  }
  function select(anime) {
    setQuery(anime.title);
    close();
    input.current?.blur();
    navigate(`/anime/${anime.id}`);
    onNavigate?.();
  }
  function keyDown(event) {
    if (event.nativeEvent.isComposing) return;
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && canSuggest) {
      event.preventDefault();
      setExpanded(true);
      if (!results.length || loading || error) return;
      setActiveIndex(previous => event.key === "ArrowDown"
        ? (previous + 1) % results.length : previous <= 0 ? results.length - 1 : previous - 1);
    } else if (event.key === "Enter" && active) {
      event.preventDefault();
      select(active);
    } else if (event.key === "Escape" && showPanel) {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  }

  return (
    <form ref={root} className="site-search" role="search" onSubmit={search} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) close(); }}>
      <Search size={16} aria-hidden="true" />
      <input
        ref={input}
        aria-label="Cari anime di website"
        aria-keyshortcuts="/"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showPanel}
        aria-controls={showPanel ? listId : undefined}
        aria-activedescendant={active ? `${listId}-${activeIndex}` : undefined}
        type="search"
        autoComplete="off"
        placeholder="Cari judul anime…"
        value={query}
        onFocus={() => setExpanded(true)}
        onClick={() => setExpanded(true)}
        onChange={event => { setQuery(event.target.value); setExpanded(true); setActiveIndex(-1); }}
        onKeyDown={keyDown}
      />
      <kbd className="site-search-shortcut" aria-hidden="true">/</kbd>
      <button type="submit" className="site-search-submit" aria-label="Cari anime" title="Cari anime"><ArrowRight size={15} /></button>
      {showPanel && <div className="site-search-panel">
        <div className="site-search-panel-heading">Saran judul</div>
        <div className="site-search-announcement site-sr-only" role="status" aria-live="polite">{loading ? "Memuat saran judul" : error ? "Saran judul belum tersedia" : `${results.length} saran judul tersedia. Gunakan panah atas atau bawah untuk memilih.`}</div>
        <ul id={listId} className="site-search-results" role="listbox" aria-label="Saran judul anime" aria-busy={loading}>
          {!loading && !error && results.map((anime, index) => <li key={anime.id} id={`${listId}-${index}`} role="option" aria-selected={activeIndex === index} className={`site-search-option${activeIndex === index ? " is-active" : ""}`} onPointerDown={event => event.preventDefault()} onPointerMove={() => setActiveIndex(index)} onClick={() => select(anime)}>
            <AnimePoster src={anime.image} className="site-search-poster" />
            <div><strong>{formatAnimeTitle(anime.title)}</strong><span>{[anime.release_date?.slice(0, 4), anime.anime_type, Number(anime.total_episodes) > 0 ? `${anime.total_episodes} episode` : ""].filter(Boolean).join(" · ") || "Lihat detail anime"}</span></div>
          </li>)}
        </ul>
        {loading ? <p className="site-search-message">Memuat saran judul…</p> : error ? <div className="site-search-message">Saran judul belum bisa dimuat. <button type="button" className="site-search-retry" onClick={reload}>Coba lagi</button></div> : results.length === 0 && <p className="site-search-message">Tidak ada judul yang cocok. Coba kata kunci lain.</p>}
        <button type="submit" className="site-search-all">Lihat semua hasil<ArrowRight size={14} /></button>
      </div>}
    </form>
  );
}
