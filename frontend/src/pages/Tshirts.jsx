import { useEffect, useState } from "react";
import hero from "../assets/tshirt-collection-hero.png";
import ProductGrid from "../components/ProductGrid";
import { api } from "../utils/api";
import { productCategoryKey } from "../utils/productCategory";

const Tshirts = () => {
  const [products, setProducts] = useState(null);
  const [catalogUnavailable, setCatalogUnavailable] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api.get("/product", { params: { category: "Tshirt" }, signal: controller.signal })
      .then(({ data }) => {
        setProducts(data.filter(({ category }) => productCategoryKey(category) === "tshirt"));
      })
      .catch(() => {
        if (!controller.signal.aborted) setCatalogUnavailable(true);
      });
    return () => controller.abort();
  }, []);

  return (
    <main>
      <img
        src={hero}
        alt="Suit Sets banner featuring two floral outfits"
        width={1905}
        height={387}
        fetchPriority="high"
        className="block h-auto w-full bg-brand-hover"
      />

      <div className="mx-auto max-w-[29rem] px-3 py-8 sm:max-w-[47.75rem] sm:px-6 sm:py-12 lg:max-w-[115rem] lg:px-8">
        <h1 className="mb-6 text-3xl font-bold tracking-tight text-ink sm:text-4xl">T-shirt Collection</h1>
        {catalogUnavailable && <p role="status" className="mb-4 text-sm text-muted">The live T-shirt catalog is currently unavailable.</p>}

        {!products && !catalogUnavailable && <p role="status">Loading T-shirts…</p>}
        {products?.length === 0 && <p className="text-muted">No T-shirts are available yet.</p>}
        {products?.length > 0 && <ProductGrid products={products} />}
      </div>
    </main>
  );
};

export default Tshirts;
