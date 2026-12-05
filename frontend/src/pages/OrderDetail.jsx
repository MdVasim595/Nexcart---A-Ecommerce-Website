import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { api } from "../utils/api";

const OrderDetail = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get(`/order/${id}`)
      .then(res => setOrder(res.data))
      .catch((err) => setError(err.response?.data?.message || "Unable to load this order"));
  }, [id]);

  if (error) return <p role="alert" className="p-4 text-danger">{error}</p>;
  if (!order) return <p className="p-4">Loading...</p>;

  return (
    <div className="p-4">

      {/* TOP */}
      <div className="bg-white p-4 rounded shadow mb-4">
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
      <div className="bg-white p-4 rounded shadow mb-4">
        <p className="font-semibold mb-1">{order.status}</p>
        <p className="text-sm text-muted">
          {new Date(order.date).toDateString()}
        </p>
      </div>

      {/* ADDRESS */}
      <div className="bg-white p-4 rounded shadow mb-4">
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

    </div>
  );
};

export default OrderDetail;
