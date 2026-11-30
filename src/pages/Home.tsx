import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  ArrowRight, Search, UserRound, Heart, ShoppingCart, Truck, Headphones,
  ShieldCheck, RefreshCw, Tag, Menu, X, ChevronRight, Star, MapPin, LogOut
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getProducts } from "../services/productService";
import { addToCart as addProductToCart, getCart } from "../services/cartService";
import { addFavorite, getFavoriteProductIds, removeFavorite } from "../services/favoriteService";
import { getCategories, type Category } from "../services/categoryService";
import { getProductRatings, type ProductRatingSummary } from "../services/ratingService";
import type { Product } from "../types/product";

const categoryDesign: Record<string, { icon: string; tint: string }> = {
  Electronics: { icon: "🎧", tint: "blue" },
  Fashion: { icon: "👕", tint: "pink" },
  "Home & Kitchen": { icon: "🛋️", tint: "green" },
  Beauty: { icon: "🧴", tint: "purple" },
  Sports: { icon: "🏀", tint: "orange" },
  Books: { icon: "📘", tint: "yellow" },
  Toys: { icon: "🧸", tint: "rose" },
};

export default function Home() {
  const [query, setQuery] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [cartCount, setCartCount] = useState(0);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [favoriteBusyId, setFavoriteBusyId] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [ratings, setRatings] = useState<Record<string, ProductRatingSummary>>({});
  const [productsLoading, setProductsLoading] = useState(true);
  const [productError, setProductError] = useState("");
  const [addingToCartId, setAddingToCartId] = useState<string | null>(null);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [notice, setNotice] = useState("");
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

  const avatarUrl = typeof user?.user_metadata.avatar_url === "string"
    ? user.user_metadata.avatar_url
    : typeof user?.user_metadata.picture === "string"
      ? user.user_metadata.picture
      : "";
  const profileName = typeof user?.user_metadata.full_name === "string"
    ? user.user_metadata.full_name
    : typeof user?.user_metadata.name === "string"
      ? user.user_metadata.name
      : user?.email ?? "My profile";

  useEffect(() => setAvatarFailed(false), [avatarUrl]);

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      try {
        const data = await getProducts();
        if (active) setProducts(data);
      } catch (error) {
        if (active) {
          setProductError(error instanceof Error ? error.message : "Could not load products.");
        }
      } finally {
        if (active) setProductsLoading(false);
      }
    }

    void loadProducts();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    getCategories().then((data) => {
      if (active) setCategories(data);
    }).catch((error) => {
      console.error("Could not load categories:", error);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    getProductRatings().then((data) => {
      if (active) setRatings(data);
    }).catch((error) => {
      console.error("Could not load product ratings:", error);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    if (loading) return () => { active = false; };
    if (!user) {
      setCartCount(0);
      return () => { active = false; };
    }

    getCart().then((items) => {
      if (active) setCartCount(items.reduce((sum, item) => sum + item.quantity, 0));
    }).catch((error) => {
      console.error("Could not load cart count:", error);
    });

    return () => { active = false; };
  }, [loading, user]);

  useEffect(() => {
    let active = true;
    if (loading) return () => { active = false; };
    if (!user) {
      setFavorites([]);
      return () => { active = false; };
    }

    getFavoriteProductIds().then((ids) => {
      if (active) setFavorites(ids);
    }).catch((error) => {
      console.error("Could not load favorites:", error);
    });

    return () => { active = false; };
  }, [loading, user]);

  useEffect(() => {
    if (!profileMenuOpen) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!profileMenuRef.current?.contains(event.target as Node)) setProfileMenuOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setProfileMenuOpen(false);
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [profileMenuOpen]);

  const filteredProducts = useMemo(() => products.filter((product) => {
    const matchesQuery = product.name.toLowerCase().includes(query.toLowerCase());
    return matchesQuery;
  }), [products, query]);

  const handleAddToCart = async (productId: string, name: string) => {
    setAddingToCartId(productId);
    try {
      await addProductToCart(productId);
      setCartCount((count) => count + 1);
      setNotice(`${name} added to your cart`);
      window.setTimeout(() => setNotice(""), 2200);
    } catch (error) {
      if (error instanceof Error && error.message === "Please log in first.") {
        navigate("/login");
        return;
      }
      setNotice(error instanceof Error ? error.message : "Could not add this product to your cart.");
      window.setTimeout(() => setNotice(""), 3000);
    } finally {
      setAddingToCartId(null);
    }
  };

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const keyword = query.trim();
    if (keyword) navigate(`/search?q=${encodeURIComponent(keyword)}`);
  };

  const toggleFavorite = async (id: string) => {
    if (!user) {
      navigate("/login");
      return;
    }
    if (favoriteBusyId) return;

    const wasFavorite = favorites.includes(id);
    setFavoriteBusyId(id);
    setFavorites((current) => wasFavorite ? current.filter((item) => item !== id) : [...current, id]);
    try {
      if (wasFavorite) await removeFavorite(id);
      else await addFavorite(id);
    } catch (error) {
      setFavorites((current) => wasFavorite ? [...current, id] : current.filter((item) => item !== id));
      setNotice(error instanceof Error ? error.message : "Could not update your favorites.");
      window.setTimeout(() => setNotice(""), 3000);
    } finally {
      setFavoriteBusyId(null);
    }
  };

  const handleSignOut = async () => {
    setProfileMenuOpen(false);
    try {
      await logout();
      navigate("/login");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to log out. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f7fc] text-slate-900">
      <div className="top-strip">
        <div className="site-container top-strip-inner">
          <span><Truck size={15} /> Free delivery on orders over $50</span>
          <span className="top-welcome">Welcome to CamMarket — Cambodia's online marketplace</span>
          <span><Headphones size={15} /> Need help? +855 12 345 678</span>
        </div>
      </div>

      <header className="site-header">
        <div className="site-container nav-wrap">
          <a className="brand" href="#" aria-label="CamMarket home">
            <span className="brand-mark"><ShoppingCart size={23} strokeWidth={2.5} /></span>
            <span><strong>Cam<span>Market</span></strong><small>Shop local. Shop easy.</small></span>
          </a>

          <button className="mobile-menu-button" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Toggle menu">
            {mobileMenu ? <X /> : <Menu />}
          </button>

          <nav className={mobileMenu ? "main-nav open" : "main-nav"}>
            <a className="active" href="#">Home</a>
            <a href="#products">Shop</a>
            <a href="#categories">Categories</a>
            <a href="#deals">Deals</a>
            <a href="#about">About Us</a>
            <a href="#contact">Contact</a>
          </nav>

          <form className="search-box" role="search" onSubmit={handleSearch}>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products..." />
            <button className="search-submit" type="submit" aria-label="Search"><Search size={19} /></button>
          </form>

          <div className="nav-actions">
            {!loading && user ? (
              <div className="profile-control" ref={profileMenuRef}>
                <button
                  className="profile-avatar-button"
                  type="button"
                  aria-label="Open profile menu"
                  aria-haspopup="true"
                  aria-expanded={profileMenuOpen}
                  title={profileName}
                  onClick={() => setProfileMenuOpen((open) => !open)}
                >
                  <span className="nav-avatar">
                    {avatarUrl && !avatarFailed
                      ? <img src={avatarUrl} alt="" referrerPolicy="no-referrer" onError={() => setAvatarFailed(true)} />
                      : <UserRound aria-hidden="true" />}
                  </span>
                </button>
                {profileMenuOpen && (
                  <div className="profile-menu" id="profile-menu">
                    <Link className="profile-menu-item" to="/profile" onClick={() => setProfileMenuOpen(false)}>
                      <UserRound aria-hidden="true" />
                      <span>Profile</span>
                    </Link>
                    <button className="profile-menu-item logout" type="button" onClick={handleSignOut}>
                      <LogOut aria-hidden="true" />
                      <span>Log out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : !loading ? (
              <Link className="account-link" aria-label="Account" to="/login"><UserRound /></Link>
            ) : null}
            <button aria-label={`Wishlist with ${favorites.length} saved products`} onClick={() => navigate(user ? "/favorites" : "/login")}><Heart /><span className="wishlist-count">{favorites.length}</span></button>
            <button className="cart-button" aria-label={`Shopping cart with ${cartCount} items`} onClick={() => navigate("/cart")}>
              <ShoppingCart /><span>{cartCount}</span>
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="hero-section" id="deals">
          <div className="site-container hero-grid">
            <div className="hero-copy">
              <span className="eyebrow">NEW ARRIVALS</span>
              <h1>Shop More, Save More<br />Only at <span>CamMarket</span></h1>
              <p>Discover quality products from trusted local sellers at great prices. Enjoy convenient delivery, secure shopping, and easy returns across Cambodia.</p>
              <div className="hero-buttons">
                <a className="button-primary" href="#products">Shop Now <ArrowRight size={18} /></a>
                <a className="button-secondary" href="#products">Explore Deals</a>
              </div>
              <div className="hero-assurances">
                <div><ShieldCheck /><span><b>Secure Shopping</b><small>Shop with confidence</small></span></div>
                <div><Truck /><span><b>Fast Delivery</b><small>Across Cambodia</small></span></div>
                <div><RefreshCw /><span><b>Easy Returns</b><small>Simple return process</small></span></div>
              </div>
            </div>

            <div className="hero-art" aria-label="Shopping promotion illustration">
              <div className="hero-glow" />
              <div className="laptop">
                <div className="laptop-screen">
                  <div className="mini-nav"><b>🛍 CamMarket</b><span>Home　 Shop　 Categories　 Deals</span></div>
                  <div className="mini-content">
                    <div><small>WEEKEND SPECIAL</small><h3>Find your<br />next favorite.</h3><span className="mini-cta">Shop deals</span></div>
                    <div className="gift-stack"><span>🎒</span><span>🎁</span><span>🛍️</span></div>
                  </div>
                  <div className="mini-categories"><span>🎧</span><span>👕</span><span>🛋️</span><span>🧴</span><span>🏀</span><span>📘</span></div>
                </div>
                <div className="laptop-base" />
              </div>
              <div className="phone">
                <div className="phone-notch" />
                <div className="phone-brand">🛍 CamMarket</div>
                <div className="phone-promo"><small>LOCAL FINDS</small><b>Great deals<br />near you</b><span>Shop now →</span></div>
                <div className="phone-icons"><span>🎧</span><span>👕</span><span>🛋️</span><span>🧴</span></div>
                <div className="phone-lines"><i /><i /><i /></div>
              </div>
              <div className="plant">🪴</div>
            </div>
          </div>
        </section>

        <section className="site-container category-section" id="categories">
          <div className="category-grid">
            {categories.map((category) => {
              const design = categoryDesign[category.name] ?? { icon: "•••", tint: "gray" };
              return (
                <Link key={category.id} to={`/category/${category.id}`} className="category-card">
                  <span className={`category-icon ${design.tint}`}>{design.icon}</span>
                  <span>{category.name}</span>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="site-container benefits">
          <div><span className="benefit-icon"><Truck /></span><span><b>Free Shipping</b><small>On orders over $50</small></span></div>
          <div><span className="benefit-icon"><Headphones /></span><span><b>24/7 Support</b><small>We're here to help</small></span></div>
          <div><span className="benefit-icon"><ShieldCheck /></span><span><b>Secure Payments</b><small>Safe checkout experience</small></span></div>
          <div><span className="benefit-icon"><Tag /></span><span><b>Great Local Prices</b><small>Discover great value</small></span></div>
        </section>

        <section className="site-container products-section" id="products">
          <div className="section-heading">
            <div><span className="eyebrow">HANDPICKED FOR YOU</span><h2>Featured Products</h2></div>
            <button onClick={() => setQuery("")}>View All <ArrowRight size={17} /></button>
          </div>
          {productsLoading ? (
            <div className="empty-state">Loading products…</div>
          ) : productError ? (
            <div className="empty-state product-error" role="alert">Could not load products: {productError}</div>
          ) : filteredProducts.length ? (
            <div className="product-grid">
            {filteredProducts.map((product) => (
              <article className="product-card" key={product.id}>
                <div className="product-image-wrap">
                  <Link className="product-image-link" to={`/product/${product.id}`} aria-label={`View ${product.name}`}>
                    {product.image_url
                      ? <img src={product.image_url} alt={product.name} loading="lazy" />
                      : <div className="product-image-placeholder" aria-label="No product image"><ShoppingCart /></div>}
                  </Link>
                  <button type="button" className={`favorite-button ${favorites.includes(product.id) ? "favorited" : ""}`} disabled={favoriteBusyId === product.id} onClick={() => void toggleFavorite(product.id)} aria-label={favorites.includes(product.id) ? `Remove ${product.name} from favorites` : `Save ${product.name} to favorites`} aria-pressed={favorites.includes(product.id)}><Heart size={18} fill={favorites.includes(product.id) ? "currentColor" : "none"} /></button>
                  <span className="product-badge">{product.stock > 0 ? "IN STOCK" : "SOLD OUT"}</span>
                </div>
                <div className="product-info">
                  {product.category?.name && <span className="product-category">{product.category.name}</span>}
                  <Link className="product-title-link" to={`/product/${product.id}`}><h3>{product.name}</h3></Link>
                  {ratings[product.id] ? (
                    <div className="rating-row" aria-label={`${ratings[product.id].average.toFixed(1)} out of 5 stars, ${ratings[product.id].count} reviews`}>
                      <Star size={14} fill="currentColor" aria-hidden="true" />
                      <b>{ratings[product.id].average.toFixed(1)}</b>
                      <small>({ratings[product.id].count} {ratings[product.id].count === 1 ? "review" : "reviews"})</small>
                    </div>
                  ) : (
                    <p className="rating-empty">No reviews yet</p>
                  )}
                  {product.description && <p className="product-description">{product.description}</p>}
                  <div className="price-row"><b>${Number(product.price).toFixed(2)}</b></div>
                  <div className="stock-row">{product.stock} available</div>
                  <button className="add-cart" disabled={product.stock <= 0 || addingToCartId === product.id} onClick={() => void handleAddToCart(product.id, product.name)}>
                    {product.stock <= 0 ? "Out of stock" : addingToCartId === product.id ? "Adding…" : "Add to cart"}
                    <ShoppingCart size={15} />
                  </button>
                </div>
              </article>
            ))}
            </div>
          ) : (
            <div className="empty-state">{products.length === 0 ? "No products available yet." : "No products found. Try another search or category."}</div>
          )}
        </section>
      </main>

      <footer id="contact">
        <div className="site-container footer-inner">
          <a className="brand footer-brand" href="#"><span className="brand-mark"><ShoppingCart size={22} /></span><span><strong>Cam<span>Market</span></strong><small>Shop local. Shop easy.</small></span></a>
          <p>Discover more from local businesses across Cambodia.</p>
          <span>© 2026 CamMarket. Demo marketplace UI.</span>
        </div>
      </footer>

      {notice && <div className="toast"><span>{notice}</span><button onClick={() => setNotice("")}>×</button></div>}
    </div>
  );
}

