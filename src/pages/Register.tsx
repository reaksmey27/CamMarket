import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { ShoppingCart } from "lucide-react";
import { supabase } from "../lib/supabase";

export default function Register() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setIsError(false);

    const { error } = await supabase.auth.signUp({ email, password });
    setLoading(false);

    if (error) {
      setIsError(true);
      setMessage(error.message);
      return;
    }

    setMessage("Registration successful! Check your email to confirm your account.");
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

          <button className="auth-submit" type="submit" disabled={loading}>
            {loading ? "Creating account…" : "Create Account"}
          </button>
          {message && <p className={`auth-message ${isError ? "error" : ""}`} role={isError ? "alert" : "status"}>{message}</p>}
        </form>

        <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
        <Link className="auth-home-link" to="/">← Back to marketplace</Link>
      </section>
    </main>
  );
}
