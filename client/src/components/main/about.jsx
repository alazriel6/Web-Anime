import { Link } from "react-router-dom";
import "../../styles/content.css";

export default function About() {
  return <main className="collection-page"><header className="collection-page-heading"><div><span className="site-eyebrow">TENTANG KOLEKSI</span><h1>Anime List by Jacob</h1><p>Tempat menyimpan tontonan dan catatan tentang anime.</p></div></header><article className="collection-about"><h2>Catatan kecil untuk tontonan berikutnya.</h2><p>Website ini berisi koleksi anime, informasi penayangan, rating pribadi Jacob, dan skor MyAnimeList. Kamu bisa menelusuri judul berdasarkan genre, musim, atau tahun rilis.</p><p>Rating Jacob adalah penilaian pribadi. Skor MAL ditampilkan terpisah agar kamu bisa membandingkan keduanya sebelum memilih tontonan.</p><Link className="site-button site-button--primary" to="/">Jelajahi koleksi</Link></article></main>;
}
