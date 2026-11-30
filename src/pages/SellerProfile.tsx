import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate } from "react-router-dom";
import { ArrowLeft, Store } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";

export default function SellerProfile() {
  const { user, loading: authLoading } = useAuth();
  const [shopName, setShopName] = useState("");
  const [phone, setPhone] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [loading, setLoading] = useState(true);
  const [isSeller, setIsSeller] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    let active = true;
    if (authLoading) return () => { active = false; };
    if (!user) {
      setLoading(false);
      return () => { active = false; };
    }
    const userId = user.id;

    async function loadProfile() {
      try {
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", userId)
          .maybeSingle();
        if (profileError) throw profileError;
        if (!active) return;
        const seller = profile?.role === "seller";
        setIsSeller(seller);
        if (seller) {
          const { data: shop, error: shopError } = await supabase
            .from("shops")
            .select("shop_name, phone, description, location")
            .eq("seller_id", userId)
            .maybeSingle();
          if (shopError) throw shopError;
          if (!active) return;
          if (shop) {
            setShopName(shop.shop_name ?? "");
            setPhone(shop.phone ?? "");
            setDescription(shop.description ?? "");
            setLocation(shop.location ?? "");
          }
        }
      } catch (loadError) {
        if (active) {
          setIsError(true);
          setMessage(loadError instanceof Error ? loadError.message : "Could not load seller profile.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProfile();
    return () => { active = false; };
  }, [authLoading, user]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !isSeller) return;
    const normalizedName = shopName.trim();
    if (!normalizedName) {
      setIsError(true);
      setMessage("Enter your shop name.");
      return;
    }

    setSaving(true);
    setMessage("");
    setIsError(false);
    try {
      const { data, error } = await supabase
        .from("shops")
        .upsert({
          seller_id: user.id,
          shop_name: normalizedName,
          phone: phone.trim() || null,
          description: description.trim() || null,
          location: location.trim() || null,
        }, { onConflict: "seller_id" })
        .select("id")
        .maybeSingle();

      if (error) throw error;
      if (!data) throw new Error("Profile was not updated. Check your account permissions.");
      setMessage("Shop information saved successfully.");
    } catch (saveError) {
      setIsError(true);
      setMessage(saveError instanceof Error ? saveError.message : "Could not update seller profile.");
    } finally {
      setSaving(false);
    }
  }

  if (authLoading || loading) {
    return <main className="seller-page"><p className="profile-loading">Loading seller profile…</p></main>;
  }
  if (!user) return <Navigate to="/login" replace />;
  if (!isSeller) {
    return (
      <main className="seller-page">
        <section className="seller-access-card">
          <Store size={36} />
          <h1>Seller access required</h1>
          <p>{message || "Only approved sellers can manage shop information."}</p>
          <Link className="button-primary" to="/seller/dashboard">Back to dashboard</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="seller-page">
      <section className="add-product-card seller-profile-card">
        <Link className="product-back-link" to="/seller/dashboard"><ArrowLeft size={16} /> Back to Seller Dashboard</Link>
        <div className="add-product-heading">
          <span className="add-product-icon"><Store /></span>
          <div><span className="eyebrow">SELLER TOOLS</span><h1>Manage Shop Profile</h1><p>Set the contact details customers can use to recognize your shop.</p></div>
        </div>

        {message && <p className={isError ? "seller-error" : "seller-success"} role={isError ? "alert" : "status"}>{message}</p>}

        <form className="add-product-form" onSubmit={handleSubmit}>
          <label htmlFor="seller-shop-name">Shop name</label>
          <input id="seller-shop-name" value={shopName} onChange={(event) => setShopName(event.target.value)} maxLength={120} required />

          <label htmlFor="seller-phone">Phone number</label>
          <input id="seller-phone" type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Your contact number" />

          <label htmlFor="seller-description">Shop description</label>
          <textarea id="seller-description" value={description} onChange={(event) => setDescription(event.target.value)} rows={4} placeholder="Tell customers about your shop" />

          <label htmlFor="seller-location">Shop location</label>
          <input id="seller-location" value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Example: Phnom Penh" />

          <button className="auth-submit" type="submit" disabled={saving}>{saving ? "Saving…" : "Save Profile"}</button>
        </form>
      </section>
    </main>
  );
}
