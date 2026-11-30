import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { getCart, removeFromCart, updateCartQuantity } from "../services/cartService";
import type { CartItem } from "../services/cartService";

export default function Cart() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [busyItemId, setBusyItemId] = useState<string | null>(null);

  const loadCart = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      setItems(await getCart());
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load your cart.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadCart(true); }, [loadCart]);

  async function changeQuantity(item: CartItem, quantity: number) {
    if (quantity < 1) return;
    if (item.products && quantity > item.products.stock) {
      setMessage("Quantity exceeds available stock.");
      return;
    }

    setBusyItemId(item.id);
    setMessage("");
    try {
      await updateCartQuantity(item.id, quantity);
      await loadCart();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update quantity.");
    } finally {
      setBusyItemId(null);
    }
  }

  async function deleteItem(itemId: string) {
    setBusyItemId(itemId);
    setMessage("");
    try {
      await removeFromCart(itemId);
      await loadCart();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not remove this item.");
    } finally {
      setBusyItemId(null);
    }
  }

  const total = items.reduce((sum, item) => {
    if (!item.products || item.products.status !== "active") return sum;
    return sum + Number(item.products.price) * item.quantity;
  }, 0);

  if (loading) {
    return <main className="cart-page"><p className="profile-loading">Loading cart…</p></main>;
  }

  return (
    <main className="cart-page">
      <div className="cart-container">
        <Link className="product-back-link" to="/"><ArrowLeft size={16} /> Continue shopping</Link>
        <div className="cart-heading"><ShoppingCart /><h1>My Shopping Cart</h1></div>
        {message && <p className="cart-message" role="alert">{message}</p>}

        {items.length === 0 ? (
          <section className="cart-empty">
            <ShoppingCart size={36} />
            <h2>{message ? "Your cart could not be loaded" : "Your cart is empty"}</h2>
            <p>{message ? "Please try again in a moment." : "Find something you love in the marketplace."}</p>
            <Link className="button-primary" to="/">Continue shopping</Link>
          </section>
        ) : (
          <div className="cart-layout">
            <section className="cart-items" aria-label="Cart items">
              {items.map((item) => {
                const product = item.products;
                const unavailable = !product || product.status !== "active";
                const busy = busyItemId === item.id;

                return (
                  <article className="cart-item" key={item.id}>
                    {product?.image_url
                      ? <img className="cart-item-image" src={product.image_url} alt={product.name} />
                      : <div className="cart-item-placeholder"><ShoppingCart /></div>}
                    <div className="cart-item-info">
                      {product ? <h2>{product.name}</h2> : <h2>Product unavailable</h2>}
                      {product && !unavailable && <p className="cart-item-price">${Number(product.price).toFixed(2)}</p>}
                      {unavailable ? (
                        <p className="cart-unavailable">This product is no longer available.</p>
                      ) : (
                        <div className="cart-quantity">
                          <button type="button" aria-label={`Decrease ${product.name} quantity`} disabled={busy || item.quantity <= 1} onClick={() => void changeQuantity(item, item.quantity - 1)}><Minus size={14} /></button>
                          <span aria-live="polite">{item.quantity}</span>
                          <button type="button" aria-label={`Increase ${product.name} quantity`} disabled={busy || item.quantity >= product.stock} onClick={() => void changeQuantity(item, item.quantity + 1)}><Plus size={14} /></button>
                          <small>{product.stock} in stock</small>
                        </div>
                      )}
                      <button className="cart-remove" type="button" disabled={busy} onClick={() => void deleteItem(item.id)}><Trash2 size={14} /> Remove</button>
                    </div>
                    {product && !unavailable && <strong className="cart-line-total">${(Number(product.price) * item.quantity).toFixed(2)}</strong>}
                  </article>
                );
              })}
            </section>

            <aside className="cart-summary">
              <h2>Order Summary</h2>
              <div><span>Subtotal</span><strong>${total.toFixed(2)}</strong></div>
              <p>Shipping and final charges will be calculated at checkout.</p>
              <button type="button" disabled>Checkout (Coming Soon)</button>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
