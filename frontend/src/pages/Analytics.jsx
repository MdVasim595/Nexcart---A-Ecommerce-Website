import { useEffect, useState } from "react";
import { api } from "../utils/api";

const Analytics = () => {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    api.get("/order/mine").then(({ data }) => setOrders(data.filter((order) => order.resell))).catch((err) => setError(err.response?.data?.message || "Unable to load reseller analytics"));
  }, []);
  const delivered = orders.filter((order) => order.status === "Delivered" && order.paymentStatus === "Paid");
  const profit = delivered.reduce((sum, order) => sum + Number(order.margin || 0), 0);
  return <main className="mx-auto max-w-5xl p-6"><h1 className="mb-4 text-2xl font-bold">Reseller analytics</h1>{error && <p role="alert" className="text-danger">{error}</p>}<div className="grid gap-4 sm:grid-cols-3"><div className="rounded bg-white p-4 shadow"><p>Orders</p><p className="text-2xl font-bold">{orders.length}</p></div><div className="rounded bg-white p-4 shadow"><p>Delivered orders</p><p className="text-2xl font-bold">{delivered.length}</p></div><div className="rounded bg-white p-4 shadow"><p>Earned commission</p><p className="text-2xl font-bold text-success">₹{profit.toFixed(2)}</p></div></div></main>;
};

export default Analytics;
