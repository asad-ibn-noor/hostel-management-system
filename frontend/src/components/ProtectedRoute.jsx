import { Navigate, Outlet, useLocation } from "react-router-dom";
import {
  getStoredToken,
  getStoredUser,
  getDefaultRouteForRole,
} from "../utils/authStorage";

const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const location = useLocation();
  const token = getStoredToken();
  const user = getStoredUser();

  if (!token || !user?.role) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const userRole = user.role.toLowerCase();

  if (allowedRoles.length > 0 && !allowedRoles.includes(userRole)) {
    return <Navigate to={getDefaultRouteForRole(userRole)} replace />;
  }

  return children ? children : <Outlet />;
};

export default ProtectedRoute;