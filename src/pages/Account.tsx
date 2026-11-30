import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, LogOut, ShoppingCart } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Account() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const name = user?.user_metadata.full_name
    || user?.user_metadata.name
    || "Marketplace User";

  async function handleLogout() {
    setError("");
    try {
      await logout();
      navigate("/login");
    } catch (logoutError) {
      setError(logoutError instanceof Error ? logoutError.message : "Unable to log out. Please try again.");
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card account-card" aria-labelledby="account-title">
        <Link className="auth-brand" to="/" aria-label="CamMarket home">
          <span className="brand-mark"><ShoppingCart size={22} /></span>
          <strong>Cam<span>Market</span></strong>
        </Link>
        <Link className="profile-back-link" to="/"><ArrowLeft size={16} /> Back to marketplace</Link>
        <span className="eyebrow">YOUR ACCOUNT</span>
        <h1 id="account-title">My Account</h1>

        <dl className="account-details">
          <div><dt>Email</dt><dd>{user?.email ?? "—"}</dd></div>
          <div><dt>Name</dt><dd>{name}</dd></div>
        </dl>

        {error && <p className="auth-message error" role="alert">{error}</p>}
        <button className="profile-signout" type="button" onClick={handleLogout}>
          <LogOut size={17} /> Log out
        </button>
      </section>
    </main>
  );
}
