export default function CollectionSkeleton({ view }) {
  const grid = view === "grid";
  return <div className="collection-skeleton" role="status" aria-label="Memuat koleksi anime" aria-busy="true"><span className="site-sr-only">Memuat koleksi anime…</span>
    <div className={grid ? "collection-poster-grid" : "collection-anime-list"} aria-hidden="true">
      {Array.from({ length: grid ? 12 : 10 }, (_, index) => <div key={index} className={grid ? "collection-poster-card collection-skeleton-card" : "collection-anime-card collection-skeleton-card"}>
        <div className="collection-skeleton-poster" /><div className="collection-skeleton-lines"><span /><span /><span /><span /></div>
      </div>)}
    </div>
  </div>;
}
