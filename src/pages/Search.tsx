import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Search as SearchIcon, ShoppingBag } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { searchProducts } from "../services/searchService";
import type { Product } from "../types/product";

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const keyword = searchParams.get("q") ?? "";
  const [input, setInput] = useState(keyword);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setInput(keyword);
    setError("");

    if (!keyword.trim()) {
      setProducts([]);
      setLoading(false);
      return () => { active = false; };
    }

    setLoading(true);
    searchProducts(keyword)
      .then((data) => { if (active) setProducts(data); })
      .catch((loadError) => {
        if (active) {
          setProducts([]);
          setError(loadError instanceof Error ? loadError.message : "Could not search products.");
        }
      })
      .finally(() => { if (active) setLoading(false); });

    return () => { active = false; };
  }, [keyword]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanInput = input.trim();
    setSearchParams(cleanInput ? { q: cleanInput } : {});
  }

  return (
    <main className="search-page">
      <div className="search-page-container">
        <Link className="product-back-link" to="/"><ArrowLeft size={16} /> Back to Marketplace</Link>
        <header className="search-page-heading">
          <span className="eyebrow">FIND YOUR NEXT FAVORITE</span>
          <h1>Search Products</h1>
          <p>Explore products from local sellers across Cambodia.</p>
        </header>

        <form className="search-page-form" onSubmit={handleSearch} role="search">
          <SearchIcon size={20} aria-hidden="true" />
          <input type="search" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Search products..." aria-label="Search products" />
          <button type="submit">Search</button>
        </form>

        {keyword && <p className="search-result-label">Results for <strong>“{keyword}”</strong></p>}
        {loading ? (
          <div className="search-empty-state"><p>Searching products…</p></div>
        ) : error ? (
          <div className="search-empty-state" role="alert"><h2>Search failed</h2><p>{error}</p></div>
        ) : products.length === 0 ? (
          <div className="search-empty-state">
            <ShoppingBag size={32} />
            <h2>{keyword ? "No products found" : "Start your search"}</h2>
            <p>{keyword ? "Try a different product name." : "Enter a product name to see matching items."}</p>
          </div>
        ) : (
          <div className="search-product-grid">
            {products.map((product) => (
              <Link className="search-product-card" key={product.id} to={`/product/${product.id}`}>
                {product.image_url
                  ? <img src={product.image_url} alt={product.name} loading="lazy" />
                  : <span className="search-product-placeholder"><ShoppingBag /></span>}
                <div><h2>{product.name}</h2><strong>${Number(product.price).toFixed(2)}</strong></div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
