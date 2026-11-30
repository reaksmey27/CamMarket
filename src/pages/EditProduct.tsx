import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ImagePlus, PackagePlus, ShoppingCart } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import { getCategories } from "../services/categoryService";
import type { Category } from "../services/categoryService";
import type { Product } from "../types/product";

const imageExtensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const maxImageSize = 5 * 1024 * 1024;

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
  const [currentImage, setCurrentImage] = useState("");
  const [newImage, setNewImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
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
        setCurrentImage(loadedProduct.image_url ?? "");
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load this product.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProduct();
    return () => { active = false; };
  }, [authLoading, id, user]);

  useEffect(() => {
    if (!newImage) {
      setPreviewUrl("");
      return;
    }
    const objectUrl = URL.createObjectURL(newImage);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [newImage]);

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
    if (newImage && !imageExtensions[newImage.type]) return setError("Use a JPG, PNG, or WebP image.");
    if (newImage && newImage.size > maxImageSize) return setError("Image must be 5 MB or smaller.");

    setSaving(true);
    let uploadedPath: string | null = null;
    let updateCompleted = false;
    try {
      let imageUrl = currentImage;
      if (newImage) {
        const extension = imageExtensions[newImage.type];
        uploadedPath = `${user.id}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from("product-images")
          .upload(uploadedPath, newImage, { contentType: newImage.type, upsert: false });
        if (uploadError) throw uploadError;

        const { data: imageData } = supabase.storage.from("product-images").getPublicUrl(uploadedPath);
        imageUrl = imageData.publicUrl;
      }

      const { data, error: updateError } = await supabase
        .from("products")
        .update({
          name: normalizedName,
          description: description.trim() || null,
          price: numericPrice,
          stock: numericStock,
          category_id: numericCategoryId,
          image_url: imageUrl || null,
        })
        .eq("id", id)
        .eq("seller_id", user.id)
        .select("id")
        .maybeSingle();

      if (updateError) throw updateError;
      if (!data) throw new Error("Product was not updated. Check seller access and database policies.");
      updateCompleted = true;
      navigate("/seller/dashboard", { state: { notice: "Product updated successfully." } });
    } catch (updateError) {
      if (uploadedPath && !updateCompleted) {
        const { error: cleanupError } = await supabase.storage.from("product-images").remove([uploadedPath]);
        if (cleanupError) console.error("Could not remove unused replacement image:", cleanupError.message);
      }
      setError(updateError instanceof Error ? updateError.message : "Could not update this product.");
    } finally {
      setSaving(false);
    }
  }

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    setNewImage(event.target.files?.[0] ?? null);
    setError("");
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

          <label htmlFor="edit-product-image">Product image</label>
          <div className="image-upload-box">
            {(previewUrl || currentImage)
              ? <img className="add-product-preview" src={previewUrl || currentImage} alt={`${product.name} preview`} />
              : <ImagePlus size={28} />}
            <input id="edit-product-image" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageChange} disabled={saving} />
            <small>{newImage ? `Selected: ${newImage.name}` : "Choose a new JPG, PNG or WebP image · up to 5 MB"}</small>
          </div>

          <div className="edit-product-actions">
            <Link className="edit-cancel-button" to="/seller/dashboard">Cancel</Link>
            <button className="auth-submit" type="submit" disabled={saving}>{saving ? newImage ? "Uploading and saving…" : "Saving…" : "Save Changes"}</button>
          </div>
        </form>
      </section>
    </main>
  );
}
