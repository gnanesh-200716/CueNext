import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import { AuthProvider, useAuth } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import PageTransition from "./components/motion/PageTransition";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import PublicOnlyRoute from "./components/auth/PublicOnlyRoute";
import AuthLoadingScreen from "./components/auth/AuthLoadingScreen";

import Home from "./pages/Home";
import Explore from "./pages/Explore";
import ExploreTVShows from "./pages/ExploreTVShows";
import Recommendations from "./pages/Recommendations";
import Search from "./pages/Search";
import Watchlist from "./pages/Watchlist";
import Profile from "./pages/Profile";
import MovieDetails from "./pages/MovieDetails";
import SignIn from "./pages/SignIn";
import SignUp from "./pages/SignUp";
import ForgotPassword from "./pages/ForgotPassword";

/**
 * Root Route Handler
 * When opening the app at "/", checks authentication:
 * - Loading: shows CueNext loading screen (no flash)
 * - Authenticated: directs to /home
 * - Unauthenticated: directs to /login
 */
function RootRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <AuthLoadingScreen message="Loading CueNext..." />;
  }

  if (user) {
    return <Navigate to="/home" replace />;
  }

  return <Navigate to="/login" replace />;
}

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <PageTransition>
            <Routes>
          {/* Root Entry Point */}
          <Route path="/" element={<RootRoute />} />

          {/* Public Authentication Routes (Redirects to /home if already logged in) */}
          <Route
            path="/login"
            element={
              <PublicOnlyRoute>
                <SignIn />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/signin"
            element={
              <PublicOnlyRoute>
                <SignIn />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/signup"
            element={
              <PublicOnlyRoute>
                <SignUp />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/forgot-password"
            element={
              <PublicOnlyRoute>
                <ForgotPassword />
              </PublicOnlyRoute>
            }
          />

          {/* Protected Streaming & Discovery Pages */}
          <Route
            path="/home"
            element={
              <ProtectedRoute>
                <Home />
              </ProtectedRoute>
            }
          />
          <Route
            path="/search"
            element={
              <ProtectedRoute>
                <Search />
              </ProtectedRoute>
            }
          />
          <Route
            path="/discover"
            element={<Navigate to="/explore/movies" replace />}
          />
          <Route
            path="/genres"
            element={<Navigate to="/explore/movies" replace />}
          />
          <Route
            path="/explore"
            element={<Navigate to="/explore/movies" replace />}
          />
          <Route
            path="/explore/movies"
            element={
              <ProtectedRoute>
                <Explore />
              </ProtectedRoute>
            }
          />
          <Route
            path="/explore/tv-shows"
            element={
              <ProtectedRoute>
                <ExploreTVShows />
              </ProtectedRoute>
            }
          />
          <Route
            path="/recommendations"
            element={
              <ProtectedRoute>
                <Recommendations />
              </ProtectedRoute>
            }
          />
          <Route
            path="/movie/:id"
            element={
              <ProtectedRoute>
                <MovieDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tv/:id"
            element={
              <ProtectedRoute>
                <MovieDetails />
              </ProtectedRoute>
            }
          />

          {/* Protected User Experience & Aliases */}
          <Route
            path="/watchlist"
            element={<Navigate to="/my-list" replace />}
          />
          <Route
            path="/favorites"
            element={<Navigate to="/my-list" replace />}
          />
          <Route
            path="/my-list"
            element={
              <ProtectedRoute>
                <Watchlist />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />

          {/* Catch-all Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </PageTransition>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;