import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../utils/api";

const ResellerOrders = () => {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    api.get("/order/mine").then(({ data }) => setOrders(data.filter((order) => order.resell))).catch((err) => setError(err.response?.data?.message || "Unable to load reseller orders"));
  }, []);
  return <main className="mx-auto max-w-5xl p-3 sm:p-5 md:p-6"><div className="mb-5 flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center"><h1 className="text-xl font-bold sm:text-2xl">My reseller orders</h1><Link to="/shop" className="text-brand underline">Shop products</Link></div>
    {error && <p role="alert" className="text-danger">{error}</p>}
    {!error && !orders.length && <p>No reseller orders yet.</p>}
    <div className="space-y-3">{orders.map((order) => <article key={order._id} className="rounded bg-white p-4 shadow"><div className="flex flex-wrap justify-between gap-2"><div><h2 className="font-semibold">{order.items?.map((item) => `${item.title} × ${item.quantity || 1}`).join(", ")}</h2><p className="text-sm text-muted">{new Date(order.date).toLocaleString()} · {order.brandName || "Reseller order"}</p></div><p className="text-right">{order.status} · {order.paymentStatus}<br />Commission ₹{Number(order.margin || 0).toFixed(2)}</p></div><p className="mt-2 text-sm">Customer: {order.address?.name}, {order.address?.city}</p></article>)}</div>
  </main>;
};

export default ResellerOrders;
