import { BookOpen, Plus, LogOut } from "lucide-react";
import { NavLink } from "react-router-dom";
import { useAdminAuth } from "../context/AdminAuthContext.jsx";
import "../styles/jacobAdmin.css";

export default function AdminLayout({ children }) {
  const { adminUser, logout } = useAdminAuth();
  return (
    <div className="jacob-workspace jacob-workspace--integrated">
      <div className="jacob-admin-bar"><nav className="jacob-admin-tabs" aria-label="Pengelolaan anime"><NavLink to="/jacob" end><BookOpen size={16} />Katalog anime</NavLink><NavLink to="/anime-insert"><Plus size={16} />Tambah anime</NavLink></nav><div className="jacob-admin-account"><span>{adminUser?.username || "Jacob"}<small>Admin</small></span><button type="button" onClick={logout} aria-label="Keluar dari admin" title="Keluar"><LogOut size={16} /></button></div></div>
      <main className="jacob-content" id="admin-content">{children}</main>
    </div>
  );
}
