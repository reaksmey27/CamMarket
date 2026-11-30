import { useEffect, useState } from "react";
import { ArrowLeft, ShoppingBag } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { getCategories, type Category as CategoryInfo } from "../services/categoryService";
import { getProductsByCategory } from "../services/categoryProductService";
import type { Product } from "../types/product";

type SortOption = "newest" | "price_low" | "price_high";

export default function Category() {
  const { id } = useParams();
  const [category, setCategory] = useState<CategoryInfo | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("newest");

  useEffect(() => {
    let active = true;

    async function loadCategory() {
      const categoryId = Number(id);
      if (!id || !Number.isSafeInteger(categoryId) || categoryId < 1) {
        setCategory(null);
        setProducts([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");
      try {
        const [categories, categoryProducts] = await Promise.all([
          getCategories(),
          getProductsByCategory(categoryId),
        ]);
        if (!active) return;
        const selectedCategory = categories.find((item) => item.id === categoryId) ?? null;
        setCategory(selectedCategory);
        setProducts(selectedCategory ? categoryProducts : []);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load this category.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadCategory();
    return () => { active = false; };
  }, [id]);

  if (loading) {
    return <main className="category-page"><p className="profile-loading">Loading category…</p></main>;
  }

  if (!category || error) {
    return (
      <main className="category-page">
        <section className="category-empty-state">
          <ShoppingBag size={32} />
          <h1>{error ? "Could not load category" : "Category not found"}</h1>
          {error && <p role="alert">{error}</p>}
          <Link className="button-primary" to="/">Back to Marketplace</Link>
        </section>
      </main>
    );
  }

  const sortedProducts = [...products].sort((a, b) => {
    if (sortBy === "price_low") return Number(a.price) - Number(b.price);
    if (sortBy === "price_high") return Number(b.price) - Number(a.price);
    return 0;
  });

  return (
    <main className="category-page">
      <div className="category-page-container">
        <Link className="product-back-link" to="/"><ArrowLeft size={16} /> Back to Marketplace</Link>
        <header className="category-page-heading">
          <span className="eyebrow">SHOP BY CATEGORY</span>
          <h1>{category.name}</h1>
          <p>Browse products in {category.name}.</p>
        </header>

        <div className="category-sort-row">
          <label htmlFor="category-sort">Sort by</label>
          <select id="category-sort" value={sortBy} onChange={(event) => setSortBy(event.target.value as SortOption)}>
            <option value="newest">Newest First</option>
            <option value="price_low">Price: Low to High</option>
            <option value="price_high">Price: High to Low</option>
          </select>
        </div>

        {sortedProducts.length === 0 ? (
          <section className="category-empty-state"><ShoppingBag size={32} /><h2>No products here yet</h2><p>Check back later for new {category.name} products.</p></section>
        ) : (
          <div className="category-product-grid">
            {sortedProducts.map((product) => (
              <Link className="category-product-card" key={product.id} to={`/product/${product.id}`}>
                {product.image_url
                  ? <img src={product.image_url} alt={product.name} loading="lazy" />
                  : <span><ShoppingBag /></span>}
                <div><h2>{product.name}</h2><strong>${Number(product.price).toFixed(2)}</strong></div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
