import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight, Search, UserRound, Heart, ShoppingCart, Truck, Headphones,
  ShieldCheck, RefreshCw, Tag, Menu, X, ChevronRight, ChevronDown, Star, MapPin, LogOut
} from "lucide-react";
import { Link, Route, Routes } from "react-router-dom";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./lib/supabase";
import Login from "./pages/Login";
import Register from "./pages/Register";

const categories = [
  { name: "Electronics", icon: "🎧", tint: "blue" },
  { name: "Fashion", icon: "👕", tint: "pink" },
  { name: "Home & Kitchen", icon: "🛋️", tint: "green" },
  { name: "Beauty", icon: "🧴", tint: "purple" },
  { name: "Sports", icon: "🏀", tint: "orange" },
  { name: "Books", icon: "📘", tint: "yellow" },
  { name: "Toys", icon: "🧸", tint: "rose" },
  { name: "More", icon: "•••", tint: "gray" },
];

const products = [
  { id: 1, name: "Smart Watch Series 8", price: 199.99, old: 249.99, rating: 4.8, reviews: 120, category: "Electronics", image: "photo-1523275335684-37898b6baf30" },
  { id: 2, name: "Wireless Earbuds", price: 59.99, old: 89.99, rating: 4.7, reviews: 95, category: "Electronics", image: "photo-1606220945770-b5b6c2c55bf1" },
  { id: 3, name: "Laptop Backpack", price: 39.99, old: 59.99, rating: 4.6, reviews: 80, category: "Fashion", image: "photo-1553062407-98eeb64c6a62" },
  { id: 4, name: "Digital Camera", price: 499.99, old: 599.99, rating: 4.9, reviews: 60, category: "Electronics", image: "photo-1516035069371-29a1b244cc32" },
];

function HomePage() {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [cartCount, setCartCount] = useState(3);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [notice, setNotice] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (mounted) setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const filteredProducts = useMemo(() => products.filter((product) => {
    const matchesQuery = product.name.toLowerCase().includes(query.toLowerCase());
    const matchesCategory = activeCategory === "All" || product.category === activeCategory;
    return matchesQuery && matchesCategory;
  }), [query, activeCategory]);

  const addToCart = (name: string) => {
    setCartCount((count) => count + 1);
    setNotice(`${name} added to your cart`);
    window.setTimeout(() => setNotice(""), 2200);
  };

  const toggleFavorite = (id: number) => {
    setFavorites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    setProfileMenuOpen(false);
    setNotice(error ? error.message : "You have been signed out");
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

          <label className="search-box">
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products..." />
            <Search size={19} />
          </label>

          <div className="nav-actions">
            {user ? (
              <div className="profile-control" ref={profileMenuRef}>
                <button
                  className="profile-trigger"
                  type="button"
                  aria-label="Open profile menu"
                  aria-haspopup="menu"
                  aria-expanded={profileMenuOpen}
                  title={profileName}
                  onClick={() => setProfileMenuOpen((open) => !open)}
                >
                  <span className="nav-avatar">
                    {avatarUrl && !avatarFailed
                      ? <img src={avatarUrl} alt="" referrerPolicy="no-referrer" onError={() => setAvatarFailed(true)} />
                      : <UserRound aria-hidden="true" />}
                  </span>
                  <span className="nav-user-name">{profileName}</span>
                  <ChevronDown className="profile-chevron" aria-hidden="true" />
                </button>
                {profileMenuOpen && (
                  <div className="profile-menu" role="menu" aria-label="Profile menu">
                    <div className="profile-menu-heading">Profile</div>
                    <div className="profile-menu-details">
                      <strong>{profileName}</strong>
                      <span>{user.email}</span>
                    </div>
                    <div className="profile-menu-divider" />
                    <button className="profile-menu-logout" type="button" role="menuitem" onClick={handleSignOut}>
                      <LogOut aria-hidden="true" />
                      <span>Log out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link className="account-link" aria-label="Account" to="/login"><UserRound /></Link>
            )}
            <button aria-label="Wishlist" onClick={() => setNotice(`You have ${favorites.length} saved products`)}><Heart /></button>
            <button className="cart-button" aria-label="Shopping cart" onClick={() => setNotice(`Your cart has ${cartCount} items`)}>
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
            {categories.map((category) => (
              <button key={category.name} className={`category-card ${activeCategory === category.name ? "selected" : ""}`} onClick={() => setActiveCategory(activeCategory === category.name ? "All" : category.name)}>
                <span className={`category-icon ${category.tint}`}>{category.icon}</span>
                <span>{category.name}</span>
              </button>
            ))}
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
            <div><span className="eyebrow">HANDPICKED FOR YOU</span><h2>{activeCategory === "All" ? "Featured Products" : activeCategory}</h2></div>
            <button onClick={() => setActiveCategory("All")}>View All <ArrowRight size={17} /></button>
          </div>
          <div className="product-grid">
            {filteredProducts.length ? filteredProducts.map((product) => (
              <article className="product-card" key={product.id}>
                <div className="product-image-wrap">
                  <img src={`https://images.unsplash.com/${product.image}?auto=format&fit=crop&w=700&q=85`} alt={product.name} />
                  <button className={`favorite-button ${favorites.includes(product.id) ? "favorited" : ""}`} onClick={() => toggleFavorite(product.id)} aria-label="Save product"><Heart size={18} fill={favorites.includes(product.id) ? "currentColor" : "none"} /></button>
                  <span className="product-badge">LOCAL PICK</span>
                </div>
                <div className="product-info">
                  <span className="product-category">{product.category}</span>
                  <h3>{product.name}</h3>
                  <div className="price-row"><b>${product.price.toFixed(2)}</b><del>${product.old.toFixed(2)}</del></div>
                  <div className="rating-row"><span className="stars">★★★★★</span><small>({product.reviews})</small></div>
                  <button className="add-cart" onClick={() => addToCart(product.name)}>Add to cart <ShoppingCart size={15} /></button>
                </div>
              </article>
            )) : <div className="empty-state">No products found. Try another search or category.</div>}
          </div>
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

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="*" element={<HomePage />} />
    </Routes>
  );
}

export default App;
