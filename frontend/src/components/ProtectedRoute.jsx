import { Navigate, useLocation } from "react-router-dom";
import { useSessionUser } from "../utils/localStorageHelper";

const ProtectedRoute = ({ children }) => {
  const location = useLocation();
  const user = useSessionUser();
  if (!user) {
    const from = { pathname: location.pathname, search: location.search, hash: location.hash };
    return <Navigate to="/register" replace state={{ from }} />;
  }

  return children;
};

export default ProtectedRoute;
