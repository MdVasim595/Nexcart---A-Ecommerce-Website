import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ProductGrid from "../components/ProductGrid";
import { api } from "../utils/api";
import { normalizeProductCategory, productCategoryKey } from "../utils/productCategory";

const Shop = () => {
  const [allProducts, setAllProducts] = useState(null);
  const [catalogUnavailable, setCatalogUnavailable] = useState(false);
  const [query, setQuery] = useSearchParams();
  const search = query.get("search") ?? "";
  const categoryLabel = normalizeProductCategory(query.get("category"));
  const category = productCategoryKey(categoryLabel);

  useEffect(() => {
    const controller = new AbortController();
    api.get("/product", { signal: controller.signal })
      .then(({ data }) => {
        if (!Array.isArray(data)) throw new Error("Invalid product catalog response");
        setAllProducts(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setCatalogUnavailable(true);
      });
    return () => controller.abort();
  }, []);

  const searchMatches = useMemo(() => {
    const terms = search.toLowerCase().split(/\s+/).filter(Boolean);
    const catalog = allProducts ?? [];
    if (!terms.length) return catalog;

    return catalog.filter((product) => {
      const categoryKey = productCategoryKey(product.category);
      const searchableCategory = categoryKey === "tshirt" ? "Tshirt T-shirt" : product.category;
      const text = [product.title, searchableCategory, product.description].join(" ").toLowerCase();
      return terms.every((term) => text.includes(term));
    });
  }, [allProducts, search]);

  const categories = new Map([["", "All categories"]]);
  for (const product of searchMatches) {
    const key = productCategoryKey(product.category);
    if (key && !categories.has(key)) categories.set(key, normalizeProductCategory(product.category));
  }
  if (category && !categories.has(category)) categories.set(category, categoryLabel);

  const products = category
    ? searchMatches.filter((product) => productCategoryKey(product.category) === category)
    : searchMatches;

  const selectCategory = (key, label) => {
    const next = new URLSearchParams(query);
    if (key) next.set("category", label);
    else next.delete("category");
    if (next.toString() !== query.toString()) setQuery(next);
  };

  return (
    <div className="mx-auto max-w-[29rem] p-3 sm:max-w-[47.75rem] sm:p-5 md:p-6 lg:max-w-[115rem] lg:px-8">
      <div className="mb-4 flex gap-2 overflow-x-auto pb-2 sm:flex-wrap sm:gap-3 sm:overflow-visible">
        {[...categories].map(([key, label]) => (
          <button
            type="button"
            key={key}
            aria-pressed={category === key}
            onClick={() => selectCategory(key, label)}
            className={`shrink-0 rounded px-3 py-2 ${
              category === key ? "bg-brand text-white" : "bg-subtle text-ink hover:bg-brand-soft hover:text-brand"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {catalogUnavailable && <p role="status">The product catalog is currently unavailable.</p>}
      {!allProducts && !catalogUnavailable && <p role="status">Loading products…</p>}
      {allProducts && (products.length ? <ProductGrid products={products} /> : <p>No products found</p>)}
    </div>
  );
};

export default Shop;
