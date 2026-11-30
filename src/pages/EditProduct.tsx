import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, PackagePlus, ShoppingCart } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import { getCategories } from "../services/categoryService";
import type { Category } from "../services/categoryService";
import type { Product } from "../types/product";

export default function EditProduct() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [isSeller, setIsSeller] = useState(false);
  const [product, setProduct] = useState<Product | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProduct() {
      if (authLoading) return;
      if (!user || !id) {
        setLoading(false);
        return;
      }

      try {
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .maybeSingle();
        if (profileError) throw profileError;
        if (!active) return;
        if (profile?.role !== "seller") {
          setIsSeller(false);
          return;
        }
        setIsSeller(true);

        const [{ data: productData, error: productError }, categoriesData] = await Promise.all([
          supabase.from("products").select("*").eq("id", id).eq("seller_id", user.id).maybeSingle(),
          getCategories(),
        ]);
        if (productError) throw productError;
        if (!active) return;
        if (!productData) {
          setError("Product not found or you do not have permission to edit it.");
          return;
        }

        const loadedProduct = productData as Product;
        setProduct(loadedProduct);
        setCategories(categoriesData);
        setName(loadedProduct.name);
        setDescription(loadedProduct.description ?? "");
        setPrice(String(loadedProduct.price));
        setStock(String(loadedProduct.stock));
        setCategoryId(String(loadedProduct.category_id ?? ""));
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load this product.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProduct();
    return () => { active = false; };
  }, [authLoading, id, user]);

  if (authLoading || loading) {
    return <main className="seller-page"><p className="profile-loading">Loading product…</p></main>;
  }

  if (!user) return <Navigate to="/login" replace />;
  if (!isSeller) {
    return (
      <main className="seller-page">
        <section className="seller-access-card">
          <PackagePlus size={36} />
          <h1>Seller access required</h1>
          <p>Only approved sellers can edit listings.</p>
          <Link className="button-primary" to="/seller/dashboard">Back to dashboard</Link>
        </section>
      </main>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!id || !user || !product) return;
    setError("");

    const normalizedName = name.trim();
    const numericPrice = Number(price);
    const numericStock = Number(stock);
    const numericCategoryId = Number(categoryId);
    if (!normalizedName) return setError("Enter a product name.");
    if (!Number.isFinite(numericPrice) || numericPrice < 0) return setError("Enter a valid non-negative price.");
    if (!Number.isInteger(numericStock) || numericStock < 0) return setError("Stock must be a whole number of 0 or more.");
    if (!categories.some((category) => category.id === numericCategoryId)) return setError("Select a valid product category.");

    setSaving(true);
    try {
      const { data, error: updateError } = await supabase
        .from("products")
        .update({
          name: normalizedName,
          description: description.trim() || null,
          price: numericPrice,
          stock: numericStock,
          category_id: numericCategoryId,
        })
        .eq("id", id)
        .eq("seller_id", user.id)
        .select("id")
        .maybeSingle();

      if (updateError) throw updateError;
      if (!data) throw new Error("Product was not updated. Check seller access and database policies.");
      navigate("/seller/dashboard", { state: { notice: "Product updated successfully." } });
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Could not update this product.");
    } finally {
      setSaving(false);
    }
  }

  if (!product) {
    return (
      <main className="seller-page">
        <section className="seller-access-card">
          <PackagePlus size={36} />
          <h1>Could not open product</h1>
          <p>{error || "Product not found or you do not have permission to edit it."}</p>
          <Link className="button-primary" to="/seller/dashboard">Back to dashboard</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="seller-page">
      <section className="add-product-card">
        <Link className="product-back-link" to="/seller/dashboard"><ArrowLeft size={16} /> Back to Seller Dashboard</Link>
        <div className="add-product-heading">
          <span className="add-product-icon"><ShoppingCart /></span>
          <div><span className="eyebrow">SELLER TOOLS</span><h1>Edit Product</h1><p>Update listing details and stock. Product status is managed separately.</p></div>
        </div>

        {error && <p className="seller-error" role="alert">{error}</p>}
        {product.image_url && <img className="edit-product-image" src={product.image_url} alt={product.name} />}

        <form className="add-product-form" onSubmit={handleSubmit}>
          <label htmlFor="edit-product-name">Product name</label>
          <input id="edit-product-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={120} required />

          <label htmlFor="edit-product-description">Description</label>
          <textarea id="edit-product-description" value={description} onChange={(event) => setDescription(event.target.value)} rows={4} />

          <div className="add-product-fields">
            <div><label htmlFor="edit-product-price">Price (USD)</label><input id="edit-product-price" type="number" min="0" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} required /></div>
            <div><label htmlFor="edit-product-stock">Stock</label><input id="edit-product-stock" type="number" min="0" step="1" value={stock} onChange={(event) => setStock(event.target.value)} required /></div>
          </div>

          <label htmlFor="edit-product-category">Product category</label>
          <select id="edit-product-category" value={categoryId} onChange={(event) => setCategoryId(event.target.value)} required>
            <option value="">Select a category</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>

          <div className="edit-product-actions">
            <Link className="edit-cancel-button" to="/seller/dashboard">Cancel</Link>
            <button className="auth-submit" type="submit" disabled={saving}>{saving ? "Saving…" : "Save Changes"}</button>
          </div>
        </form>
      </section>
    </main>
  );
}
