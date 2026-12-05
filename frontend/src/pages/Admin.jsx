import { useEffect, useState } from "react";
import axios from "axios";
import { adminApi } from "../utils/api";

const API_URL = import.meta.env.VITE_API_URL;

const showValue = (value) => {
  if (value === null || value === undefined || value === "") return "Not available";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return value.length ? `${value.length} saved` : "None";
  if (typeof value === "object") return JSON.stringify(value);
  return value;
};

const DetailRow = ({ label, value }) => (
  <div className="border-b border-line py-2">
    <p className="text-xs uppercase text-muted">{label}</p>
    <p className="font-medium break-words">{showValue(value)}</p>
  </div>
);

const Admin = () => {
  const [tab, setTab] = useState("dashboard");

  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [orderListError, setOrderListError] = useState("");
  const [users, setUsers] = useState([]);
  const [payoutRequests, setPayoutRequests] = useState([]);
  const [payoutLoading, setPayoutLoading] = useState(false);
  const [payoutError, setPayoutError] = useState("");
  const [reviewingPayout, setReviewingPayout] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userDetailLoading, setUserDetailLoading] = useState(false);
  const [userDetailError, setUserDetailError] = useState("");

  const [stats, setStats] = useState({
    totalOrders: 0,
    totalRevenue: 0,
    pending: 0,
    delivered: 0,
  });

  const [form, setForm] = useState({
    title: "",
    price: "",
    stock: "0",
    category: "",
    image: "",
    description: "",
    sizes: "",
    featured: false,
  });

  async function fetchOrders() {
    const res = await adminApi.get("/order");
    setOrders(res.data);
    setOrderListError("");
  }

  async function fetchProducts() {
    const res = await axios.get(`${API_URL}/product`);
    setProducts(res.data);
  }

  async function fetchUsers() {
    const res = await adminApi.get("/user/admin/all");
    setUsers(res.data);
  }

  async function fetchStats() {
    const res = await adminApi.get("/order/stats/summary");
    setStats(res.data);
  }

  async function fetchPayoutRequests() {
    const res = await adminApi.get("/user/admin/payout-requests");
    setPayoutRequests(res.data);
  }

  useEffect(() => {
    fetchOrders().catch(() => setOrderListError("Unable to load orders. Try refreshing."));
    fetchProducts();
    fetchUsers();
    fetchStats();
  }, []);

  const fetchUserDetail = async (email) => {
    setUserDetailLoading(true);
    setUserDetailError("");

    try {
      const res = await adminApi.get(`/user/admin/${encodeURIComponent(email)}`);
      setSelectedUser(res.data);
    } catch {
      setSelectedUser(null);
      setUserDetailError("Unable to load user details");
    }

    setUserDetailLoading(false);
  };

  const addProduct = async () => {
    if (!form.title || !form.price) return alert("Fill fields");

    await adminApi.post("/product/add", {
      ...form,
      sizes: form.sizes ? form.sizes.split(",").map((s) => s.trim()) : [],
    });

    alert("Product added");
    fetchProducts();
  };

  const deleteProduct = async (id) => {
    await adminApi.delete(`/product/${id}`);
    fetchProducts();
  };

  const updateStatus = async (id, status) => {
    try {
      await adminApi.put(`/order/${id}`, { status });
      await fetchOrders();
      await fetchStats();
    } catch (error) { alert(error.response?.data?.message || "Unable to update order status"); }
  };

  const openUsers = () => {
    setTab("users");
    setSelectedUser(null);
    setUserDetailError("");
  };

  const openPayouts = async () => {
    setTab("payouts");
    setPayoutLoading(true);
    setPayoutError("");
    try { await fetchPayoutRequests(); }
    catch { setPayoutError("Unable to load payout requests. Try refreshing."); }
    finally { setPayoutLoading(false); }
  };

  const openOrders = async () => {
    setTab("orders");
    try { await fetchOrders(); }
    catch { setOrderListError("Unable to load orders. Try refreshing."); }
  };

  const reviewPayout = async (id, status) => {
    setReviewingPayout(id);
    setPayoutError("");
    try {
      await adminApi.put(`/user/admin/payout-requests/${id}`, { status });
      await fetchPayoutRequests();
    } catch (error) { setPayoutError(error.response?.data?.message || "Unable to confirm payout status. Refresh before retrying."); }
    finally { setReviewingPayout(null); }
  };

  const formatDate = (value) => {
    if (!value) return "Not available";
    return new Date(value).toLocaleString();
  };

  const renderObjectDetails = (data, hiddenKeys = []) => {
    if (!data || Object.keys(data).length === 0) {
      return <p className="text-muted">No details saved</p>;
    }

    return Object.entries(data)
      .filter(([key]) => !hiddenKeys.includes(key))
      .map(([key, value]) => <DetailRow key={key} label={key} value={value} />);
  };

  const renderAddress = (address, index) => (
    <div key={index} className="border p-3 rounded mb-3">
      {renderObjectDetails(address)}
    </div>
  );

  const renderOrder = (order) => (
    <div key={order._id} className="border p-3 rounded mb-3">
      <div className="flex flex-col md:flex-row md:justify-between gap-2 mb-2">
        <div>
          <p className="font-semibold">Order #{order._id}</p>
          <p className="text-sm text-muted">{formatDate(order.date)}</p>
        </div>
        <div className="md:text-right">
          <p><b>Status:</b> {order.status}</p>
          <p><b>Final Amount:</b> Rs {order.finalAmount || 0}</p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <h4 className="font-semibold mb-2">Order Details</h4>
          <DetailRow label="Payment" value={order.payment} />
          <DetailRow label="Total" value={`Rs ${order.total || 0}`} />
          <DetailRow label="Items" value={order.items?.length || 0} />
          <DetailRow label="Resell" value={order.resell} />
          <DetailRow label="Margin" value={order.margin ? `Rs ${order.margin}` : ""} />
          <DetailRow label="Brand Name" value={order.brandName} />
        </div>

        <div>
          <h4 className="font-semibold mb-2">Delivery Address</h4>
          {renderObjectDetails(order.address)}
        </div>
      </div>
    </div>
  );

  const renderAdminOrderItem = (item, index) => {
    const productId = item.id || item._id || item.productId || "Not available";
    const image = item.image || item.images?.[0];

    return (
      <div key={`${productId}-${index}`} className="border rounded p-3 flex gap-3">
        <div className="w-20 h-20 bg-canvas rounded flex items-center justify-center shrink-0">
          {image ? (
            <img
              src={image}
              alt={item.title || "Product"}
              className="w-full h-full object-contain rounded"
            />
          ) : (
            <span className="text-xs text-muted text-center px-2">No image</span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="font-semibold break-words">{item.title || "Untitled product"}</p>
          <p className="text-sm text-muted break-words">
            <b>Product ID:</b> {productId}
          </p>
          <p className="text-sm text-muted">
            <b>Price:</b> Rs {item.price || 0}
          </p>
          <p className="text-sm text-muted">
            <b>Quantity:</b> {item.quantity || item.qty || 1}
          </p>
          {item.selectedSize && (
            <p className="text-sm text-muted">
              <b>Size:</b> {item.selectedSize}
            </p>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-canvas">
      <div className="md:hidden bg-ink text-white p-4 flex justify-between items-center">
        <h2 className="font-bold">Admin</h2>
        <button onClick={() => setTab("dashboard")}>Home</button>
      </div>

      <nav className="flex w-full shrink-0 gap-2 overflow-x-auto bg-ink p-3 text-white md:w-60 md:flex-col md:gap-0 md:p-4">
        <h2 className="hidden md:block text-xl font-bold mb-6">Admin Panel</h2>

        <button onClick={() => setTab("dashboard")} className="shrink-0 rounded px-3 py-2 text-left hover:bg-white/10 md:mb-2 md:px-2">Dashboard</button>
        <button onClick={() => setTab("products")} className="shrink-0 rounded px-3 py-2 text-left hover:bg-white/10 md:mb-2 md:px-2">Products</button>
        <button onClick={openOrders} className="shrink-0 rounded px-3 py-2 text-left hover:bg-white/10 md:mb-2 md:px-2">Orders</button>
        <button onClick={openUsers} className="shrink-0 rounded px-3 py-2 text-left hover:bg-white/10 md:px-2">Users</button>
        <button onClick={openPayouts} className="shrink-0 rounded px-3 py-2 text-left hover:bg-white/10 md:px-2">Payouts</button>
      </nav>

      <div className="min-w-0 flex-1 overflow-x-auto p-3 sm:p-4 md:p-6">
        {tab === "dashboard" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 shadow rounded">
              <p>Total Orders</p>
              <h2 className="text-xl font-bold">{stats.totalOrders}</h2>
            </div>

            <div className="bg-white p-4 shadow rounded">
              <p>Revenue</p>
              <h2 className="text-xl font-bold">Rs {stats.totalRevenue}</h2>
            </div>

            <div className="bg-white p-4 shadow rounded">
              <p>Pending</p>
              <h2 className="text-xl font-bold">{stats.pending}</h2>
            </div>

            <div className="bg-white p-4 shadow rounded">
              <p>Delivered</p>
              <h2 className="text-xl font-bold">{stats.delivered}</h2>
            </div>
          </div>
        )}

        {tab === "products" && (
          <>
            <h2 className="font-bold mb-4">Add Product</h2>

            <div className="bg-white p-4 shadow rounded mb-4">
              <input placeholder="Title" className="border p-2 w-full mb-2" onChange={(e) => setForm({ ...form, title: e.target.value })} />
              <input placeholder="Price" className="border p-2 w-full mb-2" onChange={(e) => setForm({ ...form, price: e.target.value })} />
              <input type="number" min="0" placeholder="Stock quantity" className="border p-2 w-full mb-2" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
              <input placeholder="Category" list="product-categories" className="border p-2 w-full mb-2" onChange={(e) => setForm({ ...form, category: e.target.value })} />
              <datalist id="product-categories"><option value="Tshirt" /></datalist>
              <input placeholder="Image URL" className="border p-2 w-full mb-2" onChange={(e) => setForm({ ...form, image: e.target.value })} />
              <input placeholder="Description" className="border p-2 w-full mb-2" onChange={(e) => setForm({ ...form, description: e.target.value })} />
              <input placeholder="Sizes (S,M,L)" className="border p-2 w-full mb-2" onChange={(e) => setForm({ ...form, sizes: e.target.value })} />

              <div className="flex items-center gap-2 mb-2">
                <input type="checkbox" onChange={(e) => setForm({ ...form, featured: e.target.checked })} />
                <label>Featured</label>
              </div>

              <button onClick={addProduct} className="button-primary w-full py-2 rounded">
                Add Product
              </button>
            </div>

            {products.map((p) => (
              <div key={p._id} className="mb-2 flex flex-col items-start justify-between gap-3 bg-white p-3 shadow sm:flex-row sm:items-center">
                <div>
                  <p className="font-bold">{p.title}</p>
                  <p>Rs {p.price} · Stock: {p.stock ?? 0}</p>
                  <label className="mt-2 block text-sm">Update stock
                    <input type="number" min="0" value={p.stockDraft ?? p.stock ?? 0} className="ml-2 w-24 border p-1" onChange={(e) => setProducts(products.map((product) => product._id === p._id ? { ...product, stockDraft: e.target.value } : product))} />
                    <button type="button" onClick={async () => { await adminApi.put(`/product/${p._id}`, { stock: Number(p.stockDraft ?? p.stock ?? 0) }); await fetchProducts(); }} className="ml-2 rounded button-primary px-3 py-1">Save</button>
                  </label>
                  <p className="text-sm">{p.description}</p>
                  <p className="text-sm text-muted">Sizes: {p.sizes?.join(", ")}</p>
                </div>

                <button onClick={() => deleteProduct(p._id)} className="button-danger px-3 py-1 rounded">
                  Delete
                </button>
              </div>
            ))}
          </>
        )}

        {tab === "orders" && (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold">Customer Orders</h2>
              <button type="button" className="button-secondary rounded px-3 py-1" onClick={openOrders}>Refresh orders</button>
            </div>
            {orderListError && <p role="alert" className="mb-3 text-danger">{orderListError}</p>}

            {orders.map((o) => (
              <div key={o._id} className="bg-white p-4 shadow mb-3 rounded">
                <div className="flex flex-col md:flex-row md:justify-between gap-3">
                  <div>
                    <p className="font-semibold">Order #{o._id}</p>
                    <p><b>User Email:</b> {o.user?.email || "Not available"}</p>
                    <p><b>Customer:</b> {o.address?.name || "Not available"}</p>
                    <p><b>Contact:</b> {o.address?.phone || "Not available"}</p>
                    <p><b>Items:</b> {o.items?.reduce((count, item) => count + Number(item.quantity || 1), 0) || 0}</p>
                    <p><b>Payment:</b> {o.payment}</p>
                    {o.resell && <p className="mt-1 text-sm text-brand"><b>Resell order</b> · {o.brandName || "Brand not provided"} · Margin ₹{Number(o.margin || 0).toFixed(2)}</p>}
                  </div>

                  <div className="md:text-right">
                    <p><b>Date:</b> {formatDate(o.date)}</p>
                    <p>Total: Rs {o.total}</p>
                    <p>Final: Rs {o.finalAmount}</p>
                    <p>Status: <b>{o.status}</b></p>
                    <p>Payment status: <b>{o.paymentStatus || "Pending"}</b></p>
                  </div>
                </div>

                <div className="mt-4">
                  <h3 className="font-semibold mb-2">Ordered Products</h3>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    {o.items?.length ? (
                      o.items.map(renderAdminOrderItem)
                    ) : (
                      <p className="text-muted">No product details saved for this order</p>
                    )}
                  </div>
                </div>

                {o.address && (
                  <div className="mt-4 bg-canvas p-3 rounded">
                    <p className="font-semibold mb-1">Delivery Address</p>
                    <p>{o.address.name}</p>
                    <p>{o.address.house}, {o.address.area}</p>
                    <p>{o.address.city}, {o.address.state} {o.address.pincode}</p>
                  </div>
                )}

                <select
                  value={o.status}
                  onChange={(e) => updateStatus(o._id, e.target.value)}
                  className="border p-2 mt-4 rounded"
                >
                  <option value="Pending">Pending</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Shipped">Shipped</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
            ))}
          </>
        )}

        {tab === "payouts" && (
          <section>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold">Payout requests</h2>
              <button type="button" onClick={openPayouts} disabled={payoutLoading || Boolean(reviewingPayout)} className="button-secondary rounded px-3 py-1 disabled:opacity-50">Refresh payouts</button>
            </div>
            {payoutError && <p role="alert" className="mb-3 text-danger">{payoutError}</p>}
            {payoutLoading && <p role="status">Loading payout requests…</p>}
            {!payoutLoading && !payoutError && !payoutRequests.length && <p>No payout requests.</p>}
            {!payoutLoading && payoutRequests.map((request) => {
              const destination = request.destination || request.user?.payout;
              const hasDestination = Boolean(destination?.upi || (destination?.accountNumber && destination?.ifsc));
              return <article key={request._id} className="mb-3 rounded bg-white p-4 shadow">
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <p className="font-semibold">{request.user?.email || "Deleted user"}</p>
                    <p>₹{Number(request.amount).toFixed(2)} · {formatDate(request.createdAt)} · {request.status}</p>
                    {request.status === "Pending" && (
                      <p className="mt-1 break-all text-sm">
                        {destination?.upi ? `UPI: ${destination.upi}` : hasDestination
                          ? `Bank: ${destination.bankName || "—"} · ${destination.accountName || "—"} · A/C ${destination.accountNumber} · ${destination.ifsc}`
                          : "Payout details unavailable"}
                      </p>
                    )}
                  </div>
                  {request.status === "Pending" && <div className="flex items-start gap-2">
                    <button type="button" disabled={!hasDestination || Boolean(reviewingPayout)} onClick={() => reviewPayout(request._id, "Paid")} className="rounded button-primary px-3 py-2 disabled:opacity-50">Mark paid</button>
                    <button type="button" disabled={Boolean(reviewingPayout)} onClick={() => reviewPayout(request._id, "Rejected")} className="rounded button-danger px-3 py-2 disabled:opacity-50">Reject</button>
                  </div>}
                </div>
                {request.status === "Pending" && <p className="mt-2 text-xs text-muted">Transfer funds manually before marking paid.</p>}
              </article>;
            })}
          </section>
        )}

        {tab === "users" && (
          <>
            {!selectedUser && (
              <>
                <h2 className="font-bold mb-4">All Users</h2>

                {userDetailError && (
                  <p className="bg-danger-soft text-danger p-3 rounded mb-3">
                    {userDetailError}
                  </p>
                )}

                {users.map((u) => (
                  <button
                    key={u._id}
                    onClick={() => fetchUserDetail(u.email)}
                    className="bg-white p-4 shadow mb-3 rounded w-full text-left hover:bg-brand-soft transition"
                  >
                    <div className="flex flex-col md:flex-row md:justify-between gap-2">
                      <div>
                        <p><b>Name:</b> {u.name || "Not available"}</p>
                        <p><b>Email:</b> {u.email}</p>
                        <p><b>Phone:</b> {u.phone || "Not available"}</p>
                      </div>

                      <div className="md:text-right">
                        <p>Orders: {u.totalOrders}</p>
                        <p>Spend: Rs {u.totalSpend}</p>
                        <p>{u.isVerified ? "Verified" : "Not Verified"}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </>
            )}

            {userDetailLoading && (
              <div className="bg-white p-4 shadow rounded">Loading user details...</div>
            )}

            {selectedUser && !userDetailLoading && (
              <div>
                <button onClick={() => setSelectedUser(null)} className="button-secondary px-4 py-2 rounded mb-4">
                  Back to Users
                </button>

                <div className="bg-white p-4 shadow rounded mb-4">
                  <div className="flex flex-col md:flex-row md:justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-bold">{selectedUser.user?.name || "User Detail"}</h2>
                      <p className="text-muted">{selectedUser.user?.email}</p>
                    </div>
                    <div className="md:text-right">
                      <p><b>Total Orders:</b> {selectedUser.totalOrders}</p>
                      <p><b>Total Spend:</b> Rs {selectedUser.totalSpend}</p>
                      <p><b>Status:</b> {selectedUser.user?.isVerified ? "Verified" : "Not Verified"}</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
                  <div className="bg-white p-4 shadow rounded">
                    <h3 className="font-bold mb-3">Profile & Contact</h3>
                    <DetailRow label="Name" value={selectedUser.user?.name} />
                    <DetailRow label="Email" value={selectedUser.user?.email} />
                    <DetailRow label="Phone" value={selectedUser.user?.phone} />
                    <DetailRow label="Verified" value={selectedUser.user?.isVerified} />
                    <DetailRow label="Created At" value={formatDate(selectedUser.user?.createdAt)} />
                  </div>

                  <div className="bg-white p-4 shadow rounded">
                    <h3 className="font-bold mb-3">Bank / Payout Details</h3>
                    {Object.hasOwn(selectedUser.user ?? {}, "payout")
                      ? renderObjectDetails(selectedUser.user.payout)
                      : <p role="alert" className="text-danger">The API did not return payout details. Check that the backend is running the latest version.</p>}
                  </div>
                </div>

                <div className="bg-white p-4 shadow rounded mb-4">
                  <h3 className="font-bold mb-3">Saved Addresses</h3>
                  {selectedUser.user?.addresses?.length
                    ? selectedUser.user.addresses.map(renderAddress)
                    : <p className="text-muted">No saved addresses</p>}
                </div>

                <div className="bg-white p-4 shadow rounded mb-4">
                  <h3 className="font-bold mb-3">Other Stored User Details</h3>
                  {renderObjectDetails(selectedUser.user, [
                    "_id",
                    "__v",
                    "otp",
                    "name",
                    "email",
                    "phone",
                    "isVerified",
                    "createdAt",
                    "payout",
                    "addresses",
                  ])}
                </div>

                <div className="bg-white p-4 shadow rounded">
                  <h3 className="font-bold mb-3">Orders</h3>
                  {selectedUser.orders?.length
                    ? selectedUser.orders.map(renderOrder)
                    : <p className="text-muted">No orders found</p>}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Admin;
