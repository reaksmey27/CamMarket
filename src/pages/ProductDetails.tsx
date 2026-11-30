import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ShoppingCart } from "lucide-react";
import { supabase } from "../lib/supabase";
import { addToCart } from "../services/cartService";
import { addFavorite, removeFavorite } from "../services/favoriteService";
import { useAuth } from "../context/AuthContext";
import ProductReviews from "../components/ProductReviews";
import type { Product } from "../types/product";

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [product, setProduct] = useState<Product | null>(null);
  const [shopId, setShopId] = useState<string | null>(null);
  const [shopName, setShopName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imageFailed, setImageFailed] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState("");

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
      setIsFavorite(false);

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

        if (user && productData) {
          const { data: favorite, error: favoriteError } = await supabase
            .from("favorites")
            .select("id")
            .eq("user_id", user.id)
            .eq("product_id", productData.id)
            .maybeSingle();

          if (favoriteError) {
            console.error("Could not check favorite status:", favoriteError.message);
          } else if (active) {
            setIsFavorite(Boolean(favorite));
          }
        }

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
  }, [id, user]);

  async function handleFavorite() {
    if (!user) {
      navigate("/login");
      return;
    }
    if (!product) return;

    setFavoriteLoading(true);
    try {
      if (isFavorite) {
        await removeFavorite(product.id);
        setIsFavorite(false);
      } else {
        await addFavorite(product.id);
        setIsFavorite(true);
      }
    } catch (favoriteError) {
      console.error("Could not update favorite:", favoriteError);
      setActionMessage(favoriteError instanceof Error ? favoriteError.message : "Could not update favorites.");
    } finally {
      setFavoriteLoading(false);
    }
  }

  async function handleAddToCart() {
    if (!product) return;
    setAddingToCart(true);
    setActionMessage("");
    try {
      await addToCart(product.id);
      navigate("/cart");
    } catch (error) {
      if (error instanceof Error && error.message === "Please log in first.") {
        navigate("/login");
        return;
      }
      setActionMessage(error instanceof Error ? error.message : "Could not add this product to your cart.");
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
            {actionMessage && <p className="cart-message" role="alert">{actionMessage}</p>}
            <div className="product-detail-actions">
              <button className="product-detail-add" type="button" disabled={product.stock <= 0 || addingToCart} onClick={() => void handleAddToCart()}>
                {product.stock <= 0 ? "Out of Stock" : addingToCart ? "Adding…" : "Add to Cart"}
              </button>
              <button className={`product-detail-favorite ${isFavorite ? "favorited" : ""}`} type="button" disabled={favoriteLoading} onClick={() => void handleFavorite()} aria-pressed={isFavorite}>
                {favoriteLoading ? "Please wait…" : isFavorite ? "♥ Remove Favorite" : "♡ Add to Favorites"}
              </button>
            </div>
          </div>
        </article>
        <ProductReviews productId={product.id} />
      </div>
    </main>
  );
}
