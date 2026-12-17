import { useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Settings2, Menu, X } from "lucide-react";
import useIsAdmin from "../../hooks/useIsAdmin.js";
import AnimeSearch from "./AnimeSearch.jsx";
import "../../styles/navbar.css";

export default function Navbar() {
  const isAdmin = useIsAdmin();
  const [open, setOpen] = useState(false);
  const menuToggle = useRef(null);
  const { pathname } = useLocation();
  const adminActive = pathname === "/jacob" || pathname === "/anime-insert" || pathname.startsWith("/anime-edit/");

  return (
    <header className="site-header" onKeyDown={event => {
      if (event.key === "Escape" && open) {
        setOpen(false);
        menuToggle.current?.focus();
      }
    }}>
      <div className="site-header-inner">
        <Link to="/" className="site-brand" title="Beranda Jacob Anime List"><span className="site-monogram" aria-hidden="true">J</span><span className="site-wordmark">Jacob<span className="site-brand-subtitle">ANIME LIST</span></span></Link>
        <button ref={menuToggle} className="site-menu-toggle" type="button" aria-label={open ? "Tutup menu navigasi" : "Buka menu navigasi"} aria-expanded={open} aria-controls="site-navigation" onClick={() => setOpen(!open)}>{open ? <X size={19} /> : <Menu size={19} />}<span>Menu</span></button>
        <nav id="site-navigation" className={`site-navigation${open ? " is-open" : ""}`} aria-label="Navigasi utama">
          <NavLink to="/" end onClick={() => setOpen(false)}>Beranda</NavLink>
          <NavLink to="/anime-list" onClick={() => setOpen(false)}>Daftar anime</NavLink>
          <NavLink to="/jadwal-tayang" onClick={() => setOpen(false)}>Jadwal</NavLink>
          <NavLink to="/ongoing" onClick={() => setOpen(false)}>Ongoing</NavLink>
          <NavLink to="/segera-tayang" onClick={() => setOpen(false)}>Segera tayang</NavLink>
          <NavLink to="/genre" onClick={() => setOpen(false)}>Genre</NavLink>
          <NavLink to="/tahun-rilis" onClick={() => setOpen(false)}>Tahun rilis</NavLink>
          <NavLink to="/about" onClick={() => setOpen(false)}>Tentang</NavLink>
        </nav>
        <AnimeSearch onNavigate={() => setOpen(false)} />
        {isAdmin && <Link to="/jacob" aria-label="Kelola anime" className={`site-admin-link${adminActive ? " is-active" : ""}`} title="Khusus admin" onClick={() => setOpen(false)}><Settings2 size={16} /><span>Kelola anime</span></Link>}
      </div>
    </header>
  );
}
