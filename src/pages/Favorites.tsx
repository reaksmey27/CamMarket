import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Heart, ShoppingBag, Trash2 } from "lucide-react";
import { getFavorites, removeFavorite, type Favorite } from "../services/favoriteService";

export default function Favorites() {
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [removingId, setRemovingId] = useState<string | null>(null);

  const loadFavorites = useCallback(async () => {
    setLoading(true);
    try {
      setFavorites(await getFavorites());
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load your favorites.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadFavorites(); }, [loadFavorites]);

  async function handleRemove(productId: string) {
    setRemovingId(productId);
    setMessage("");
    try {
      await removeFavorite(productId);
      setFavorites((current) => current.filter((favorite) => favorite.product_id !== productId));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not remove this favorite.");
    } finally {
      setRemovingId(null);
    }
  }

  const availableFavorites = favorites.filter((favorite) => favorite.products?.status === "active");

  if (loading) {
    return <main className="favorites-page"><p className="profile-loading">Loading favorites…</p></main>;
  }

  return (
    <main className="favorites-page">
      <div className="favorites-container">
        <Link className="product-back-link" to="/"><ArrowLeft size={16} /> Continue shopping</Link>
        <header className="favorites-heading">
          <span className="favorites-heading-icon"><Heart size={21} fill="currentColor" /></span>
          <div><span className="eyebrow">SAVED FOR LATER</span><h1>My Favorites</h1></div>
        </header>

        {message && <p className="cart-message" role="alert">{message}</p>}

        {availableFavorites.length === 0 ? (
          <section className="favorites-empty">
            <ShoppingBag size={34} />
            <h2>{message ? "Favorites could not be loaded" : "Nothing saved yet"}</h2>
            <p>{message ? "Please try again in a moment." : "Save products you like and find them here later."}</p>
            {!message && <Link className="button-primary" to="/">Explore products</Link>}
            {message && <button className="button-secondary" type="button" onClick={() => void loadFavorites()}>Try again</button>}
          </section>
        ) : (
          <div className="favorites-grid">
            {availableFavorites.map(({ id, product_id: productId, products: product }) => product && (
              <article className="favorite-card" key={id}>
                <Link className="favorite-card-image" to={`/product/${product.id}`}>
                  {product.image_url
                    ? <img src={product.image_url} alt={product.name} loading="lazy" />
                    : <span><ShoppingBag /></span>}
                </Link>
                <div className="favorite-card-content">
                  <div><Link to={`/product/${product.id}`}><h2>{product.name}</h2></Link><strong>${Number(product.price).toFixed(2)}</strong></div>
                  <button type="button" aria-label={`Remove ${product.name} from favorites`} disabled={removingId === productId} onClick={() => void handleRemove(productId)}>
                    <Trash2 size={15} /> {removingId === productId ? "Removing…" : "Remove"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
