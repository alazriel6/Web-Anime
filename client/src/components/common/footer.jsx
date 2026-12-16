import { Link } from "react-router-dom";
import "../../styles/footer.css";

export default function Footer() {
  return <footer className="site-footer"><div><Link to="/" className="site-footer-brand">Jacob / Anime List</Link><span>Koleksi, catatan, dan rekomendasi anime.</span></div><div><Link to="/anime-list">Daftar anime</Link><Link to="/about">Tentang</Link><a href="mailto:Lazyboy801@gmail.com">Kontak</a></div></footer>;
}
