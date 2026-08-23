import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import AuthLoadingScreen from "./AuthLoadingScreen";

export default function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <AuthLoadingScreen message="Loading CineMatch..." />;
  }

  if (user) {
    const fromPath = location.state?.from?.pathname;
    const destination = fromPath && fromPath !== "/login" && fromPath !== "/signup" ? fromPath : "/home";
    return <Navigate to={destination} replace />;
  }

  return children;
}
