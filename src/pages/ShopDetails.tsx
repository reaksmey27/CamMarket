import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, MapPin, Phone, ShoppingBag, Store } from "lucide-react";
import { supabase } from "../lib/supabase";

type Shop = {
  id: string;
  seller_id: string;
  shop_name: string;
  description: string | null;
  phone: string | null;
  location: string | null;
};

type ShopProduct = {
  id: string;
  name: string;
  price: number | string;
  image_url: string | null;
};

export default function ShopDetails() {
  const { id } = useParams();
  const [shop, setShop] = useState<Shop | null>(null);
  const [products, setProducts] = useState<ShopProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadShop() {
      if (!id) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");
      try {
        const { data: shopData, error: shopError } = await supabase
          .from("shops")
          .select("id, seller_id, shop_name, description, phone, location")
          .eq("id", id)
          .maybeSingle();

        if (shopError) throw shopError;
        if (!active) return;
        if (!shopData) {
          setShop(null);
          setProducts([]);
          return;
        }

        setShop(shopData as Shop);
        const { data: productData, error: productError } = await supabase
          .from("products")
          .select("id, name, price, image_url")
          .eq("seller_id", shopData.seller_id)
          .eq("status", "active")
          .order("created_at", { ascending: false });

        if (productError) throw productError;
        if (active) setProducts((productData ?? []) as ShopProduct[]);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load this shop.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadShop();
    return () => { active = false; };
  }, [id]);

  if (loading) {
    return <main className="shop-page"><p className="profile-loading">Loading shop…</p></main>;
  }

  if (!shop) {
    return (
      <main className="shop-page">
        <section className="shop-empty-state">
          <Store size={34} />
          <h1>{error ? "Could not load shop" : "Shop not found"}</h1>
          {error && <p>{error}</p>}
          <Link className="button-primary" to="/">Back to Marketplace</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="shop-page">
      <div className="shop-container">
        <Link className="product-back-link" to="/"><ArrowLeft size={16} /> Back to Marketplace</Link>
        <section className="shop-profile-card">
          <span className="shop-store-icon"><Store /></span>
          <div className="shop-profile-copy">
            <span className="eyebrow">LOCAL SELLER</span>
            <h1>{shop.shop_name}</h1>
            {shop.description && <p className="shop-description">{shop.description}</p>}
            <div className="shop-contact-details">
              {shop.location && <span><MapPin size={15} /> {shop.location}</span>}
              {shop.phone && <a href={`tel:${shop.phone}`}><Phone size={14} /> {shop.phone}</a>}
            </div>
          </div>
        </section>

        <div className="shop-products-heading"><div><span className="eyebrow">SHOP LOCAL</span><h2>Shop Products</h2></div><span>{products.length} active {products.length === 1 ? "product" : "products"}</span></div>
        {error && <p className="seller-error" role="alert">Products could not be loaded: {error}</p>}

        {products.length === 0 ? (
          <section className="shop-empty-products"><ShoppingBag /><p>This shop has no active products yet.</p></section>
        ) : (
          <div className="shop-product-grid">
            {products.map((product) => (
              <Link className="shop-product-card" key={product.id} to={`/product/${product.id}`}>
                {product.image_url
                  ? <img src={product.image_url} alt={product.name} loading="lazy" />
                  : <div className="shop-product-placeholder"><ShoppingBag /></div>}
                <div><h3>{product.name}</h3><strong>${Number(product.price).toFixed(2)}</strong></div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
