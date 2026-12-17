import { createContext } from "react";

export const AdminAuthContext = createContext(null);

export function hasAdminSession(session) {
  return session?.loading === false && session.isAuthenticated === true && session.adminUser?.role === "admin";
}
