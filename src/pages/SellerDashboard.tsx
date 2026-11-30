import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, PackagePlus, Pencil, Trash2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import type { Product } from "../types/product";

export default function SellerDashboard() {
  const { user } = useAuth();
  const location = useLocation();
  const notice = (location.state as { notice?: string } | null)?.notice;
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSeller, setIsSeller] = useState(false);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError("");

    try {
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError) throw profileError;
      const sellerApproved = profile?.role === "seller";
      setIsSeller(sellerApproved);

      if (!sellerApproved) {
        setProducts([]);
        return;
      }

      const { data, error: productsError } = await supabase
        .from("products")
        .select("*")
        .eq("seller_id", user.id)
        .order("created_at", { ascending: false });

      if (productsError) throw productsError;
      setProducts((data ?? []) as Product[]);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load your seller dashboard.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { void loadProducts(); }, [loadProducts]);

  async function deleteProduct(product: Product) {
    if (!window.confirm(`Delete “${product.name}”? This cannot be undone.`)) return;

    setDeletingId(product.id);
    setError("");
    try {
      const { data, error: deleteError } = await supabase
        .from("products")
        .delete()
        .eq("id", product.id)
        .eq("seller_id", user?.id ?? "")
        .select("id");

      if (deleteError) throw deleteError;
      if (!data?.length) throw new Error("Product was not deleted. Check seller access and database policies.");
      setProducts((current) => current.filter((item) => item.id !== product.id));
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not delete this product.");
    } finally {
      setDeletingId(null);
    }
  }

  if (loading) {
    return <main className="seller-page"><p className="profile-loading">Loading seller dashboard…</p></main>;
  }

  if (!isSeller && !error) {
    return (
      <main className="seller-page">
        <section className="seller-access-card">
          <PackagePlus size={36} />
          <h1>Seller access required</h1>
          <p>Your account is a customer account. Seller tools will be available after seller approval.</p>
          <Link className="button-primary" to="/">Back to Marketplace</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="seller-page">
      <div className="seller-container">
        <Link className="product-back-link" to="/"><ArrowLeft size={16} /> Back to Marketplace</Link>
        <header className="seller-heading">
          <div>
            <span className="eyebrow">CAMMARKET SELLER TOOLS</span>
            <h1>Seller Dashboard</h1>
            <p>Manage your marketplace products and stock.</p>
          </div>
          <Link className="seller-add-button" to="/seller/products/new">
            <PackagePlus size={17} /> Add Product
          </Link>
          <Link className="seller-profile-button" to="/seller/profile">Manage Shop Profile</Link>
        </header>

        {notice && <p className="seller-success" role="status">{notice}</p>}
        {error && <p className="seller-error" role="alert">{error}</p>}

        <section className="seller-stats" aria-label="Product totals">
          <article><span>Total Products</span><strong>{products.length}</strong></article>
          <article><span>Active Products</span><strong>{products.filter((product) => product.status === "active").length}</strong></article>
          <article><span>Pending Products</span><strong>{products.filter((product) => product.status === "pending").length}</strong></article>
        </section>

        <section className="seller-products">
          <div className="seller-products-heading"><h2>My Products</h2><span>{products.length} listings</span></div>
          {products.length === 0 ? (
            <div className="seller-empty"><PackagePlus /><h3>No products yet</h3><p>Your approved listings will appear here.</p></div>
          ) : (
            <div className="seller-table-wrap">
              <table className="seller-table">
                <thead><tr><th>Product</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {products.map((product) => (
                    <tr key={product.id}>
                      <td>
                        <div className="seller-product-cell">
                          {product.image_url
                            ? <img src={product.image_url} alt="" />
                            : <span className="seller-product-placeholder"><PackagePlus size={18} /></span>}
                          <span>{product.name}</span>
                        </div>
                      </td>
                      <td>${Number(product.price).toFixed(2)}</td>
                      <td>{product.stock}</td>
                      <td><span className={`seller-status ${product.status}`}>{product.status}</span></td>
                      <td>
                        <div className="seller-actions">
                          <Link className="seller-edit-link" to={`/seller/products/${product.id}/edit`}><Pencil size={14} /> Edit</Link>
                          <button type="button" className="delete" disabled={deletingId === product.id} onClick={() => void deleteProduct(product)}><Trash2 size={14} /> {deletingId === product.id ? "Deleting…" : "Delete"}</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
