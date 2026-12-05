import { useEffect, useState } from "react";
import { api } from "../../utils/api";

const Resell = ({ onViewEarnings }) => {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    api.get("/order/mine", { signal: controller.signal })
      .then(({ data }) => setOrders(data.filter((order) => order.resell)))
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.response?.data?.message || "Unable to load resell orders");
      });
    return () => controller.abort();
  }, []);

  const completed = orders?.filter((order) => order.status === "Delivered" && order.paymentStatus === "Paid") || [];
  const revenue = completed.reduce((sum, order) => sum + Number(order.finalAmount ?? order.total ?? 0), 0);
  const commission = completed.reduce((sum, order) => sum + Number(order.margin || 0), 0);

  return (
    <section className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Resell Dashboard</h1>
        <button type="button" onClick={onViewEarnings} className="button-secondary rounded-lg px-4 py-2">
          Earnings and payouts
        </button>
      </div>
      {error && <p role="alert" className="text-danger">{error}</p>}
      {!orders && !error && <p role="status">Loading resell orders…</p>}
      {orders && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              ["Total orders", orders.length],
              ["Delivered and paid sales", `₹${revenue.toFixed(2)}`],
              ["Earned commission", `₹${commission.toFixed(2)}`],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-white p-4 shadow">
                <p className="text-sm text-muted">{label}</p>
                <p className="text-2xl font-bold">{value}</p>
              </div>
            ))}
          </div>
          <div className="rounded-xl bg-white p-4 shadow">
            <h2 className="mb-4 font-semibold">Resell orders</h2>
            {!orders.length && <p>No resell orders yet.</p>}
            {orders.map((order) => (
              <article key={order._id} className="flex flex-wrap justify-between gap-2 border-b border-line py-3">
                <div>
                  <p className="font-medium">
                    {order.items?.map((item) => `${item.title} × ${item.quantity || 1}`).join(", ") || `Order #${order._id}`}
                  </p>
                  <p className="text-xs text-muted">{new Date(order.date).toLocaleDateString()} · {order.brandName || "Resell order"}</p>
                  <p className="text-xs text-muted">{order.status} · Payment {order.paymentStatus || "Pending"}</p>
                </div>
                <div className="text-sm">
                  <p className="font-semibold">₹{Number(order.finalAmount ?? order.total ?? 0).toFixed(2)}</p>
                  <p className="text-muted">Margin ₹{Number(order.margin || 0).toFixed(2)}</p>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
};

export default Resell;
