import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../utils/api";

const Wishlist = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadWishlist = async () => {
    try { const { data } = await api.get("/user/wishlist"); setProducts(data); }
    catch (err) { setError(err.response?.data?.message || "Unable to load your wishlist"); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadWishlist(); }, []);

  const remove = async (id) => {
    try { await api.delete(`/user/wishlist/${id}`); setProducts((current) => current.filter((product) => product._id !== id)); }
    catch (err) { setError(err.response?.data?.message || "Unable to update your wishlist"); }
  };

  if (loading) return <p>Loading wishlist…</p>;
  if (error) return <p role="alert" className="text-danger">{error}</p>;
  if (!products.length) return <div><h2 className="mb-2 text-xl font-bold">Wishlist</h2><p>No saved products yet.</p><Link className="text-brand underline" to="/shop">Browse products</Link></div>;

  return <section><h2 className="mb-4 text-xl font-bold">Wishlist</h2><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {products.map((product) => <article key={product._id} className="rounded bg-white p-4 shadow">
      <Link to={`/product/${product._id}`}><img src={product.image} alt={product.title} className="mb-3 h-40 w-full object-contain" /><h3 className="font-semibold">{product.title}</h3></Link>
      <p className="my-2">₹{product.price}</p><button type="button" onClick={() => remove(product._id)} className="text-sm text-danger">Remove</button>
    </article>)}
  </div></section>;
};

export default Wishlist;
