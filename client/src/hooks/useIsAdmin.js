import { useAdminAuth } from "../context/AdminAuthContext.jsx";
import { hasAdminSession } from "../context/adminSession.js";

export default function useIsAdmin() {
  return hasAdminSession(useAdminAuth());
}
