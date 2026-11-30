import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ShoppingCart } from "lucide-react";
import { supabase } from "../lib/supabase";
import type { Product } from "../types/product";

export default function ProductDetails() {
  const { id } = useParams();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadProduct() {
      if (!id) {
        setProduct(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");
      setImageFailed(false);

      try {
        const { data, error: queryError } = await supabase
          .from("products")
          .select("*")
          .eq("id", id)
          .eq("status", "active")
          .maybeSingle();

        if (!active) return;
        if (queryError) setError(queryError.message);
        setProduct(data as Product | null);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load this product.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProduct();
    return () => { active = false; };
  }, [id]);

  if (loading) {
    return <main className="product-detail-page"><p className="profile-loading">Loading product…</p></main>;
  }

  if (error || !product) {
    return (
      <main className="product-detail-page">
        <section className="product-not-found">
          <h1>{error ? "Unable to load product" : "Product not found"}</h1>
          {error && <p>{error}</p>}
          <Link className="button-primary" to="/">Back to Marketplace</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="product-detail-page">
      <div className="product-detail-container">
        <Link className="product-back-link" to="/"><ArrowLeft size={16} /> Back to Marketplace</Link>
        <article className="product-detail-card">
          <div className="product-detail-image">
            {product.image_url && !imageFailed
              ? <img src={product.image_url} alt={product.name} onError={() => setImageFailed(true)} />
              : <div className="product-image-placeholder" aria-label="No product image"><ShoppingCart /></div>}
          </div>
          <div className="product-detail-info">
            {product.category?.name && <span className="product-category">{product.category.name}</span>}
            <span className={`product-availability ${product.stock > 0 ? "available" : "unavailable"}`}>
              {product.stock > 0 ? "Available" : "Out of stock"}
            </span>
            <h1>{product.name}</h1>
            <p className="product-detail-price">${Number(product.price).toFixed(2)}</p>
            <p className="product-detail-description">{product.description || "No description available."}</p>
            <p className="product-detail-stock">Stock: {product.stock} {product.stock === 1 ? "item" : "items"}</p>
            <button className="product-detail-add" type="button" disabled={product.stock <= 0}>
              {product.stock > 0 ? "Add to Cart" : "Out of Stock"}
            </button>
          </div>
        </article>
      </div>
    </main>
  );
}
