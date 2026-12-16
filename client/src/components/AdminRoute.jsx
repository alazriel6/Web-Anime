import { Navigate, useLocation } from "react-router-dom";
import { useAdminAuth } from "../context/AdminAuthContext.jsx";
import "../styles/jacobAdmin.css";

export default function AdminRoute({ children }) {
  const { isAdmin, loading } = useAdminAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="jacob-session-screen" role="status">Memeriksa sesi…</div>
    );
  }

  if (!isAdmin) {
    // Arahkan ke link rahasia /jacob jika belum login
    return <Navigate to="/jacob" state={{ from: location }} replace />;
  }

  return children;
}

