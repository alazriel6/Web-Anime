import { Navigate, useLocation } from "react-router-dom";

export default function ExploreRedirect({ to }) {
  const { search, hash } = useLocation();
  return <Navigate replace to={{ pathname: to, search, hash }} />;
}
