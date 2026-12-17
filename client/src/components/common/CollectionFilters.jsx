import { useEffect, useRef, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { seasonCompare } from "../../lib/anime.js";
import { WATCH_STATUSES } from "../../lib/watchStatus.js";
import useCompactLayout from "../../hooks/useCompactLayout.js";

function FilterFields({ anime, params, onFilter }) {
  const genres = [...new Set(anime.flatMap(item => item.genres || []).filter(Boolean))].sort();
  const seasons = [...new Set(anime.flatMap(item => item.seasons || []).filter(Boolean))].sort(seasonCompare);
  const years = [...new Set(anime.map(item => item.release_date?.slice(0, 4)).filter(Boolean))].sort((a, b) => Number(b) - Number(a));
  return <>
    <div className="collection-filter-fields">
      <div className="collection-filter-field"><label htmlFor="filter-genre">Genre</label><select id="filter-genre" value={params.get("genre") || ""} onChange={event => onFilter({ genre: event.target.value })}><option value="">Semua genre</option>{genres.map(name => <option key={name}>{name}</option>)}</select></div>
      <div className="collection-filter-field"><label htmlFor="filter-season">Musim</label><select id="filter-season" value={params.get("season") || ""} onChange={event => onFilter({ season: event.target.value })}><option value="">Semua musim</option>{seasons.map(name => <option key={name}>{name}</option>)}</select></div>
      <div className="collection-filter-field"><label htmlFor="filter-year">Tahun rilis</label><select id="filter-year" value={params.get("tahun") || ""} onChange={event => onFilter({ tahun: event.target.value })}><option value="">Semua tahun</option>{years.map(name => <option key={name}>{name}</option>)}</select></div>
      <div className="collection-filter-field"><label htmlFor="filter-status">Tontonan Jacob</label><select id="filter-status" value={params.get("status") || ""} onChange={event => onFilter({ status: event.target.value })}><option value="">Semua status</option>{WATCH_STATUSES.map(status => <option key={status.value} value={status.value}>{status.label}</option>)}</select></div>
    </div>
    {["genre", "season", "tahun", "status"].some(key => params.get(key)) && <button className="collection-reset" type="button" onClick={() => onFilter({ genre: "", season: "", tahun: "", status: "" })}>Reset filter</button>}
  </>;
}

function FilterDrawer(props) {
  const [open, setOpen] = useState(false);
  const dialog = useRef(null);
  const trigger = useRef(null);
  const count = ["genre", "season", "tahun", "status"].filter(key => props.params.get(key)).length;
  useEffect(() => {
    if (!open) return;
    const element = dialog.current;
    const overflow = document.body.style.overflow;
    element.showModal();
    document.body.style.overflow = "hidden";
    return () => { element.close(); document.body.style.overflow = overflow; };
  }, [open]);
  return <div className="collection-mobile-filters">
    <button ref={trigger} type="button" className="site-button" aria-haspopup="dialog" aria-controls="collection-filter-dialog" aria-expanded={open} onClick={() => setOpen(true)}><SlidersHorizontal size={16} />Filter{count > 0 && <span aria-label={`${count} filter aktif`}>({count})</span>}</button>
    <dialog ref={dialog} id="collection-filter-dialog" className="collection-filter-dialog" aria-labelledby="collection-filter-title" onClose={() => { setOpen(false); trigger.current?.focus(); }} onClick={event => {
      const rect = event.currentTarget.getBoundingClientRect();
      if (event.target === event.currentTarget && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) setOpen(false);
    }}>
      <header><h2 id="collection-filter-title">Saring koleksi</h2><button type="button" className="site-icon-button" aria-label="Tutup filter" onClick={() => setOpen(false)}><X size={18} /></button></header>
      <FilterFields {...props} />
      <button type="button" className="site-button site-button--primary collection-filter-apply" onClick={() => setOpen(false)}>Lihat hasil</button>
    </dialog>
  </div>;
}

export default function CollectionFilters(props) {
  const compact = useCompactLayout();
  return compact ? <FilterDrawer {...props} /> : <section className="collection-panel collection-filter-panel"><h2><SlidersHorizontal size={16} />Saring koleksi</h2><FilterFields {...props} /></section>;
}
