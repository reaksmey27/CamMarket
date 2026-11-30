import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ArrowLeft, ImagePlus, PackagePlus, ShoppingCart } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { getCategories } from "../services/categoryService";
import type { Category } from "../services/categoryService";

const allowedImageTypes: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const maxImageSize = 5 * 1024 * 1024;

export default function AddProduct() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [sellerCheckLoading, setSellerCheckLoading] = useState(true);
  const [isSeller, setIsSeller] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("1");
  const [categoryId, setCategoryId] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    if (authLoading) return () => { active = false; };
    if (!user) {
      setSellerCheckLoading(false);
      return () => { active = false; };
    }
    const userId = user.id;

    async function checkSellerAccess() {
      try {
        const { data, error: profileError } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", userId)
          .maybeSingle();
        if (!active) return;
        if (profileError) throw profileError;
        setIsSeller(data?.role === "seller");
      } catch (profileError) {
        if (active) setError(profileError instanceof Error ? profileError.message : "Could not verify seller access.");
      } finally {
        if (active) setSellerCheckLoading(false);
      }
    }

    void checkSellerAccess();

    return () => { active = false; };
  }, [authLoading, user]);

  useEffect(() => {
    if (!image) {
      setPreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(image);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  useEffect(() => {
    if (!isSeller) return;
    let active = true;

    async function loadCategories() {
      try {
        const data = await getCategories();
        if (active) setCategories(data);
      } catch (loadError) {
        if (active) setCategoriesError(loadError instanceof Error ? loadError.message : "Could not load categories.");
      } finally {
        if (active) setCategoriesLoading(false);
      }
    }

    void loadCategories();
    return () => { active = false; };
  }, [isSeller]);

  if (authLoading || sellerCheckLoading) {
    return <main className="seller-page"><p className="profile-loading">Checking seller access…</p></main>;
  }

  if (!user) return <Navigate to="/login" replace />;
  if (!isSeller) {
    return (
      <main className="seller-page">
        <section className="seller-access-card">
          <PackagePlus size={36} />
          <h1>Seller access required</h1>
          <p>{error || "Only approved sellers can create product listings."}</p>
          <Link className="button-primary" to="/seller/dashboard">Back to dashboard</Link>
        </section>
      </main>
    );
  }

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedImage = event.target.files?.[0] ?? null;
    setImage(selectedImage);
    setError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    setError("");

    const normalizedName = name.trim();
    const numericPrice = Number(price);
    const numericStock = Number(stock);
    const numericCategoryId = Number(categoryId);

    if (!normalizedName) return setError("Enter a product name.");
    if (!Number.isFinite(numericPrice) || numericPrice < 0) return setError("Enter a valid non-negative price.");
    if (!Number.isInteger(numericStock) || numericStock < 0) return setError("Stock must be a whole number of 0 or more.");
    if (!categories.some((category) => category.id === numericCategoryId)) return setError("Select a valid product category.");
    if (!image) return setError("Please select a product image.");
    if (!allowedImageTypes[image.type]) return setError("Use a JPG, PNG, or WebP image.");
    if (image.size > maxImageSize) return setError("Image must be 5 MB or smaller.");

    setSubmitting(true);
    let uploadedPath: string | null = null;
    try {
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();
      if (profileError) throw profileError;
      if (profile?.role !== "seller") throw new Error("Seller access is required to add products.");

      const extension = allowedImageTypes[image.type];
      uploadedPath = `${user.id}/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from("product-images")
        .upload(uploadedPath, image, { contentType: image.type, upsert: false });
      if (uploadError) throw uploadError;

      const { data: imageData } = supabase.storage.from("product-images").getPublicUrl(uploadedPath);
      const { error: insertError } = await supabase.from("products").insert({
        seller_id: user.id,
        category_id: numericCategoryId,
        name: normalizedName,
        description: description.trim() || null,
        price: numericPrice,
        stock: numericStock,
        image_url: imageData.publicUrl,
        status: "pending",
      });

      if (insertError) {
        const { error: cleanupError } = await supabase.storage.from("product-images").remove([uploadedPath]);
        if (cleanupError) console.error("Could not remove unused product image:", cleanupError.message);
        uploadedPath = null;
        throw insertError;
      }

      navigate("/seller/dashboard", { state: { notice: "Product submitted for approval." } });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not submit this product.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="seller-page">
      <section className="add-product-card">
        <Link className="product-back-link" to="/seller/dashboard"><ArrowLeft size={16} /> Back to Seller Dashboard</Link>
        <div className="add-product-heading">
          <span className="add-product-icon"><ShoppingCart /></span>
          <div><span className="eyebrow">SELLER TOOLS</span><h1>Add New Product</h1><p>Listings are submitted for approval before appearing in the marketplace.</p></div>
        </div>

        {error && <p className="seller-error" role="alert">{error}</p>}

        <form className="add-product-form" onSubmit={handleSubmit}>
          <label htmlFor="product-name">Product name</label>
          <input id="product-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Enter product name" maxLength={120} required />

          <label htmlFor="product-description">Description</label>
          <textarea id="product-description" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Describe your product" rows={4} />

          <div className="add-product-fields">
            <div><label htmlFor="product-price">Price (USD)</label><input id="product-price" type="number" min="0" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} placeholder="0.00" required /></div>
            <div><label htmlFor="product-stock">Stock</label><input id="product-stock" type="number" min="0" step="1" value={stock} onChange={(event) => setStock(event.target.value)} required /></div>
          </div>

          <label htmlFor="product-category">Product category</label>
          <select
            id="product-category"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            disabled={categoriesLoading || categories.length === 0}
            required
          >
            <option value="">{categoriesLoading ? "Loading categories…" : "Select a category"}</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
          {categoriesError
            ? <small className="category-error" role="alert">Could not load categories: {categoriesError}</small>
            : categories.length === 0 && !categoriesLoading
              ? <small className="category-error">No categories found. Add categories in Supabase first.</small>
              : null}

          <label htmlFor="product-image">Product image</label>
          <div className="image-upload-box">
            {previewUrl ? <img className="add-product-preview" src={previewUrl} alt="Selected product preview" /> : <ImagePlus size={28} />}
            <input id="product-image" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageChange} required />
            <small>JPG, PNG or WebP · up to 5 MB</small>
          </div>

          <button className="auth-submit" type="submit" disabled={submitting || categoriesLoading || categories.length === 0}>
            {submitting ? "Uploading and submitting…" : "Submit for Approval"}
          </button>
        </form>
      </section>
    </main>
  );
}
