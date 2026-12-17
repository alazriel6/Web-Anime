import { NavLink, Outlet } from "react-router-dom";
import "../../styles/content.css";
import "../../styles/animeExplore.css";

export default function ExploreLayout() {
  return <main className="collection-page explore-page">
    <header className="collection-page-heading"><h1>Jelajahi anime</h1></header>
    <nav className="explore-child-navigation" aria-label="Navigasi jelajahi anime">
      <NavLink to="/jelajahi/ongoing">Ongoing</NavLink>
      <NavLink to="/jelajahi/segera-tayang">Segera tayang</NavLink>
      <NavLink to="/jelajahi/jadwal">Jadwal tayang</NavLink>
    </nav>
    <Outlet />
  </main>;
}
