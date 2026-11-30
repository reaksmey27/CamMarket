import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <main className="auth-page">
        <p className="profile-loading">Checking your sign-in…</p>
      </main>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  return <Outlet />;
}
