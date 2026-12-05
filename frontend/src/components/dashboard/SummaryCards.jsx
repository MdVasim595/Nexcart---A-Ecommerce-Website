import { useEffect, useState } from "react";
import { api } from "../../utils/api";

const SummaryCards = () => {
  const [summary, setSummary] = useState({ orders: 0, spent: 0, earnings: 0 });
  const [error, setError] = useState("");
  useEffect(() => {
    Promise.all([api.get("/order/mine"), api.get("/user/earnings")])
      .then(([orderResponse, earningsResponse]) => {
        const orders = orderResponse.data;
        setSummary({
          orders: orders.length,
          spent: orders.filter((order) => order.paymentStatus === "Paid").reduce((sum, order) => sum + Number(order.finalAmount || 0), 0),
          earnings: Number(earningsResponse.data.balance || 0),
        });
      })
      .catch((err) => setError(err.response?.data?.message || "Unable to load account summary"));
  }, []);

  return <section><h2 className="mb-4 text-xl font-bold">Account summary</h2>{error && <p role="alert" className="mb-3 text-danger">{error}</p>}<div className="grid gap-4 sm:grid-cols-3">
    {[["Orders", summary.orders], ["Paid spend", `₹${summary.spent.toFixed(2)}`], ["Available reseller earnings", `₹${summary.earnings.toFixed(2)}`]].map(([label, value]) => <div key={label} className="rounded bg-white p-4 shadow"><p className="text-sm text-muted">{label}</p><p className="mt-1 text-xl font-bold">{value}</p></div>)}
  </div></section>;
};

export default SummaryCards;
