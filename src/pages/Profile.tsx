import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ArrowLeft, LogOut, ShoppingCart, UserRound } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";

export default function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return;
      setUser(session?.user ?? null);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  if (loading) {
    return <main className="auth-page"><p className="profile-loading">Loading profile…</p></main>;
  }

  if (!user) return <Navigate to="/login" replace />;

  const avatarUrl = typeof user.user_metadata.avatar_url === "string"
    ? user.user_metadata.avatar_url
    : typeof user.user_metadata.picture === "string"
      ? user.user_metadata.picture
      : "";
  const profileName = typeof user.user_metadata.full_name === "string"
    ? user.user_metadata.full_name
    : typeof user.user_metadata.name === "string"
      ? user.user_metadata.name
      : user.email ?? "Marketplace user";

  async function handleSignOut() {
    setError("");
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      setError(signOutError.message);
      return;
    }
    navigate("/");
  }

  return (
    <main className="auth-page">
      <section className="auth-card profile-card" aria-labelledby="profile-title">
        <Link className="auth-brand" to="/" aria-label="CamMarket home">
          <span className="brand-mark"><ShoppingCart size={22} /></span>
          <strong>Cam<span>Market</span></strong>
        </Link>

        <Link className="profile-back-link" to="/"><ArrowLeft size={16} /> Back to marketplace</Link>
        <div className="profile-photo-large">
          {avatarUrl && !avatarFailed
            ? <img src={avatarUrl} alt={`${profileName}'s profile`} referrerPolicy="no-referrer" onError={() => setAvatarFailed(true)} />
            : <UserRound aria-hidden="true" />}
        </div>
        <span className="eyebrow">YOUR ACCOUNT</span>
        <h1 id="profile-title">{profileName}</h1>
        <p className="profile-email">{user.email}</p>

        <div className="profile-info">
          <span>Signed in with</span>
          <strong>{user.app_metadata.provider === "google" ? "Google" : "Email and password"}</strong>
        </div>

        {error && <p className="auth-message error" role="alert">{error}</p>}
        <button className="profile-signout" type="button" onClick={handleSignOut}>
          <LogOut size={17} /> Log out
        </button>
      </section>
    </main>
  );
}
