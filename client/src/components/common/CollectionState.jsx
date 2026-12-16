import { BookOpen } from "lucide-react";

export default function CollectionState({ loading, error, onRetry, children }) {
  return <div className="collection-state" role={error ? "alert" : "status"}>{loading ? <p>Memuat koleksi anime…</p> : error ? <><h2>Koleksi belum dapat dimuat</h2><p>{error}</p><button className="site-button" onClick={onRetry}>Coba lagi</button></> : <><BookOpen size={28} />{children}</>}</div>;
}
