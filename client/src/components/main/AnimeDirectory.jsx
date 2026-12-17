import { formatAnimeTitle } from "../../lib/displayTitle.js";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import useAnimeCollection from "../../hooks/useAnimeCollection.js";
import CollectionState from "../common/CollectionState.jsx";
import CollectionSidebar from "../common/CollectionSidebar.jsx";
import "../../styles/content.css";

export default function AnimeDirectory({ kind }) {
  const { anime, loading, error, reload } = useAnimeCollection();
  const [descending, setDescending] = useState(false);
  const title = kind === "genre" ? "Jelajahi genre" : kind === "year" ? "Anime menurut tahun" : "Daftar anime";
  const description = kind === "genre" ? "Pilih genre yang sesuai dengan suasana hati kamu." : kind === "year" ? "Temukan kembali anime dari tahun penayangannya." : "Seluruh judul dalam koleksi, disusun menurut abjad.";
  const items = kind === "genre" ? [...new Set(anime.flatMap(item => item.genres || []).filter(Boolean))].sort()
    : kind === "year" ? [...new Set(anime.map(item => item.release_date?.slice(0, 4)).filter(Boolean))].sort((a, b) => Number(b) - Number(a))
    : [...anime].sort((a, b) => descending ? b.title.localeCompare(a.title) : a.title.localeCompare(b.title));
  const groups = kind === "anime" ? [...new Set(items.map(item => /^[a-z]/i.test(item.title) ? item.title[0].toUpperCase() : "#"))] : [];
  return <main className="collection-page"><header className="collection-page-heading"><div><span className="site-eyebrow">JELAJAHI KOLEKSI</span><h1>{title}</h1><p>{description}</p></div>{kind === "anime" && <button className="site-button" type="button" onClick={() => setDescending(!descending)}>Urutan: {descending ? "Z–A" : "A–Z"}</button>}</header><div className="collection-layout"><section className="collection-main">
    {loading || error || !items.length ? <CollectionState loading={loading} error={error} onRetry={reload}><h2>Koleksi masih kosong</h2><p>Daftar akan tersedia setelah anime ditambahkan.</p></CollectionState> : kind === "anime" ? <div className="collection-alphabet-list">{groups.map(letter => <section key={letter}><h2>{letter}</h2><ul>{items.filter(item => (/^[a-z]/i.test(item.title) ? item.title[0].toUpperCase() : "#") === letter).map(item => <li key={item.id}><Link to={`/anime/${item.id}`}><span>{formatAnimeTitle(item.title)}</span><ArrowRight size={14} /></Link></li>)}</ul></section>)}</div> : <div className={`collection-directory-grid${kind === "year" ? " collection-directory-grid--years" : ""}`}>{items.map(name => {
      const count = anime.filter(item => kind === "genre" ? item.genres?.includes(name) : item.release_date?.startsWith(name)).length;
      return <Link key={name} to={`/?${kind === "genre" ? "genre" : "tahun"}=${encodeURIComponent(name)}`}><strong>{name}</strong><span>{count} anime<ArrowRight size={14} /></span></Link>;
    })}</div>}
  </section><CollectionSidebar anime={anime} /></div></main>;
}
