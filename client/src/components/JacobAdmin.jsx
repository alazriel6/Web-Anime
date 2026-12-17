import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useAdminAuth } from "../context/AdminAuthContext.jsx";
import useIsAdmin from "../hooks/useIsAdmin.js";
import AdminLayout from "./AdminLayout.jsx";
import AnimeCatalog from "./AnimeCatalog.jsx";
import "../styles/jacobAdmin.css";

export default function JacobAdmin() {
  const { login, loading } = useAdminAuth();
  const isAdmin = useIsAdmin();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState("jacob");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const result = await login(username.trim(), password);
    if (!result.success) setError(result.error);
    else {
      const target = location.state?.from?.pathname;
      navigate(target === "/anime-insert" || /^\/anime-edit\/\d+$/.test(target || "")
        ? target : "/jacob", { replace: true });
    }
    setSubmitting(false);
  }

  if (loading) return <div className="jacob-session-screen" role="status">Memeriksa sesi…</div>;
  if (isAdmin) return <AdminLayout><AnimeCatalog /></AdminLayout>;

  return (
    <main className="jacob-login-page">
      <section className="jacob-login-panel" aria-labelledby="login-title">
        <span className="jacob-eyebrow">PENGELOLAAN KATALOG</span>
        <h1 id="login-title">Masuk ke admin</h1>
        <p>Kelola judul, detail, dan koleksi anime kamu.</p>
        {error && <div className="jacob-notice jacob-notice--error" role="alert">{error}</div>}
        <form onSubmit={handleSubmit}>
          <fieldset disabled={submitting} className="jacob-fields">
            <label htmlFor="admin-username">Username</label>
            <input id="admin-username" autoComplete="username" value={username} onChange={event => setUsername(event.target.value)} required />
            <label htmlFor="admin-password">Password</label>
            <div className="jacob-password">
              <input id="admin-password" type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} required />
              <button type="button" aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>{showPassword ? "Sembunyikan" : "Lihat"}</button>
            </div>
            <button className="jacob-button jacob-button--primary jacob-login-submit" type="submit">{submitting ? "Memverifikasi…" : "Masuk"}<ArrowRight size={17} /></button>
          </fieldset>
        </form>
      </section>
      <Link className="jacob-back-link" to="/"><ArrowLeft size={16} />Kembali ke website</Link>
    </main>
  );
}
