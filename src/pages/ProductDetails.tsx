import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ShoppingCart } from "lucide-react";
import { supabase } from "../lib/supabase";
import { addToCart } from "../services/cartService";
import type { Product } from "../types/product";

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const [shopId, setShopId] = useState<string | null>(null);
  const [shopName, setShopName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imageFailed, setImageFailed] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [cartMessage, setCartMessage] = useState("");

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
      setShopId(null);
      setShopName("");

      try {
        const { data, error: queryError } = await supabase
          .from("products")
          .select("*")
          .eq("id", id)
          .eq("status", "active")
          .maybeSingle();

        if (!active) return;
        if (queryError) throw queryError;
        const productData = data as Product | null;
        setProduct(productData);

        if (productData?.seller_id) {
          const { data: shop, error: shopError } = await supabase
            .from("shops")
            .select("id, shop_name")
            .eq("seller_id", productData.seller_id)
            .maybeSingle();

          if (shopError) {
            console.error("Could not load seller shop:", shopError.message);
          } else if (active && shop) {
            setShopId(shop.id);
            setShopName(shop.shop_name);
          }
        }
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load this product.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProduct();
    return () => { active = false; };
  }, [id]);

  async function handleAddToCart() {
    if (!product) return;
    setAddingToCart(true);
    setCartMessage("");
    try {
      await addToCart(product.id);
      navigate("/cart");
    } catch (error) {
      if (error instanceof Error && error.message === "Please log in first.") {
        navigate("/login");
        return;
      }
      setCartMessage(error instanceof Error ? error.message : "Could not add this product to your cart.");
    } finally {
      setAddingToCart(false);
    }
  }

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
            {shopId && (
              <Link className="product-shop-link" to={`/shop/${shopId}`}>
                Visit {shopName}<span aria-hidden="true">→</span>
              </Link>
            )}
            <p className="product-detail-stock">Stock: {product.stock} {product.stock === 1 ? "item" : "items"}</p>
            {cartMessage && <p className="cart-message" role="alert">{cartMessage}</p>}
            <button className="product-detail-add" type="button" disabled={product.stock <= 0 || addingToCart} onClick={() => void handleAddToCart()}>
              {product.stock <= 0 ? "Out of Stock" : addingToCart ? "Adding…" : "Add to Cart"}
            </button>
          </div>
        </article>
      </div>
    </main>
  );
}
