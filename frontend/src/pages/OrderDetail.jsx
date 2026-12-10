import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { api } from "../utils/api";
import OrderReturns from "../components/OrderReturns";

const OrderDetail = () => {
  const { id } = useParams();
  const [result, setResult] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    api.get(`/order/${id}`, { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setResult({ id, order: data }); })
      .catch((err) => {
        if (!controller.signal.aborted) setResult({ id, error: err.response?.data?.message || "Unable to load this order" });
      });
    return () => controller.abort();
  }, [id]);

  if (result?.id !== id) return <p className="p-4">Loading...</p>;
  if (result.error) return <p role="alert" className="p-4 text-danger">{result.error}</p>;
  const { order } = result;

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4 sm:p-6">

      {/* TOP */}
      <div className="bg-white p-4 rounded shadow">
        <div className="flex gap-3">

          <div className="w-full space-y-3">
            {order.items.map((item, index) => <div key={`${item.product}-${index}`} className="flex items-center gap-3 border-b pb-3">
              <img src={item.image} alt={item.title} className="h-20 w-20 rounded object-contain" />
              <div><p className="font-semibold">{item.title}</p><p className="text-sm text-muted">Size: {item.selectedSize || "N/A"} · Qty: {item.quantity || 1}</p><p className="text-sm">₹{item.price} × {item.quantity || 1}</p></div>
            </div>)}
            <p className="text-sm text-muted">Payment: {order.payment} ({order.paymentStatus})</p>
          </div>
        </div>
      </div>

      {/* STATUS */}
      <div className="bg-white p-4 rounded shadow">
        <p className="font-semibold mb-1">{order.status}</p>
        <p className="text-sm text-muted">
          {new Date(order.date).toDateString()}
        </p>
      </div>

      <OrderReturns key={order._id} order={order} onChange={(updated) => {
        setResult((current) => current?.id === id ? { id, order: updated } : current);
      }} />

      {/* ADDRESS */}
      <div className="bg-white p-4 rounded shadow">
        <h3 className="font-semibold mb-2">Delivery Address</h3>
        <p>{order.address?.name}</p>
        <p>{order.address?.house}, {order.address?.area}</p>
        <p>{order.address?.city}, {order.address?.state}</p>
        <p>{order.address?.pincode}</p>
        <p>{order.address?.phone}</p>
      </div>

      {/* PRICE */}
      <div className="bg-white p-4 rounded shadow">
        <h3 className="font-semibold mb-2">Total Product Price</h3>
        <p className="text-lg font-bold">₹{order.total}</p>
      </div>

    </main>
  );
};

export default OrderDetail;
