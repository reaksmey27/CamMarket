import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { ShoppingCart } from "lucide-react";
import { supabase } from "../lib/supabase";

export default function Register() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (password !== confirmPassword) {
      setIsError(true);
      setMessage("Passwords do not match.");
      return;
    }

    setLoading(true);
    setMessage("");
    setIsError(false);

    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName.trim() } },
      });
      if (error) throw error;
      setMessage("Account created! Please check your email to confirm your account.");
    } catch (error) {
      setIsError(true);
      setMessage(error instanceof Error ? error.message : "Unable to create your account. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleRegister() {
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
      setMessage(error instanceof Error ? error.message : "Unable to start Google sign-up. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="register-title">
        <Link className="auth-brand" to="/" aria-label="CamMarket home">
          <span className="brand-mark"><ShoppingCart size={22} /></span>
          <strong>Cam<span>Market</span></strong>
        </Link>
        <span className="eyebrow">JOIN CAMMARKET</span>
        <h1 id="register-title">Create your account</h1>
        <p className="auth-subtitle">Discover great local finds across Cambodia.</p>

        <form className="auth-form" onSubmit={handleRegister}>
          <label htmlFor="register-full-name">Full name</label>
          <input
            id="register-full-name"
            type="text"
            placeholder="Your full name"
            autoComplete="name"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            required
          />

          <label htmlFor="register-email">Email address</label>
          <input
            id="register-email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="register-password">Password</label>
          <input
            id="register-password"
            type="password"
            placeholder="Create a password"
            autoComplete="new-password"
            minLength={6}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          <small className="auth-hint">Use at least 6 characters.</small>

          <label htmlFor="register-confirm-password">Confirm password</label>
          <input
            id="register-confirm-password"
            type="password"
            placeholder="Confirm your password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
          />

          <button className="auth-submit" type="submit" disabled={loading}>
            {loading ? "Creating account…" : "Create Account"}
          </button>
          {message && <p className={`auth-message ${isError ? "error" : ""}`} role={isError ? "alert" : "status"}>{message}</p>}
        </form>

        <div className="auth-divider"><span>or</span></div>
        <button className="google-login" type="button" onClick={handleGoogleRegister} disabled={loading}>
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="" />
          <span>{loading ? "Connecting…" : "Sign up with Google"}</span>
        </button>

        <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
        <Link className="auth-home-link" to="/">← Back to marketplace</Link>
      </section>
    </main>
  );
}
