import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import ProductGrid from "../components/ProductGrid";
import { useLocation } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL;

const Shop = () => {
  const [allProducts, setAllProducts] = useState([]); // 🔥 NEW
  const [category, setCategory] = useState("All");

  const location = useLocation();
  const query = new URLSearchParams(location.search);
  const search = query.get("search");
  const categoryQuery = query.get("category");

  // 🔥 LOAD FROM DB
  useEffect(() => {
   axios.get(`${API_URL}/product`)
      .then(res => {
        setAllProducts(res.data);
      });
  }, []);

  // 🔥 FILTER LOGIC (same as before)
  const products = useMemo(() => {
    let data = [...allProducts];

    // 🔍 Search
    if (search) {
      data = data.filter((p) =>
        p.title.toLowerCase().includes(search.toLowerCase())
      );
    }

    // 📦 Category button
    if (category !== "All") {
      data = data.filter((p) => p.category === category);
    }

    // 📦 URL category
    if (categoryQuery) {
      data = data.filter((p) => p.category === categoryQuery);
    }

    return data;

  }, [search, category, categoryQuery, allProducts]);

  // 🔥 Dynamic categories (DB se)
  const categories = ["All", ...new Set(allProducts.map((p) => p.category))];

  return (
    <div className="mx-auto max-w-[29rem] p-3 sm:max-w-[47.75rem] sm:p-5 md:p-6 lg:max-w-[115rem] lg:px-8">

      {/* Category buttons */}
      <div className="mb-4 flex gap-2 overflow-x-auto pb-2 sm:flex-wrap sm:gap-3 sm:overflow-visible">
        {categories.map((c, i) => (
          <button
            key={i}
            onClick={() => setCategory(c)}
            className={`shrink-0 rounded px-3 py-2 ${
              category === c ? "bg-brand text-white" : "bg-subtle text-ink hover:bg-brand-soft hover:text-brand"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Products */}
      {products.length ? <ProductGrid products={products} /> : <p>No products found</p>}

    </div>
  );
};

export default Shop;
