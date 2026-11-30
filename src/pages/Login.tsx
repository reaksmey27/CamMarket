import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShoppingCart } from "lucide-react";
import { supabase } from "../lib/supabase";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setIsError(false);

    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      navigate("/");
    } catch (error) {
      setIsError(true);
      setMessage(error instanceof Error ? error.message : "Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setLoading(true);
    setMessage("");
    setIsError(false);

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin },
      });
      if (error) throw error;
    } catch (error) {
      setIsError(true);
      setMessage(error instanceof Error ? error.message : "Unable to start Google sign-in. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="login-title">
        <Link className="auth-brand" to="/" aria-label="CamMarket home">
          <span className="brand-mark"><ShoppingCart size={22} /></span>
          <strong>Cam<span>Market</span></strong>
        </Link>
        <span className="eyebrow">WELCOME BACK</span>
        <h1 id="login-title">Sign in to your account</h1>
        <p className="auth-subtitle">Shop local. Shop easy.</p>

        <form className="auth-form" onSubmit={handleLogin}>
          <label htmlFor="login-email">Email address</label>
          <input
            id="login-email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            placeholder="Enter your password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          <button className="auth-submit" type="submit" disabled={loading}>
            {loading ? "Please wait…" : "Sign In"}
          </button>
          {message && <p className={`auth-message ${isError ? "error" : ""}`} role="alert">{message}</p>}
        </form>

        <div className="auth-divider"><span>or</span></div>
        <button className="google-login" type="button" onClick={handleGoogleLogin} disabled={loading}>
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="" />
          <span>{loading ? "Connecting…" : "Continue with Google"}</span>
        </button>

        <p className="auth-switch">New to CamMarket? <Link to="/register">Create an account</Link></p>
        <Link className="auth-home-link" to="/">← Back to marketplace</Link>
      </section>
    </main>
  );
}
