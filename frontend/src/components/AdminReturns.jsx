import { useEffect, useState } from "react";
import { adminApi } from "../utils/api";
import { openReturnStatuses, refundAmount } from "../utils/returns";
import ReturnSummary from "./ReturnSummary";

const actions = {
  Requested: [["Approved", "Approve"], ["Rejected", "Reject"]],
  Approved: [["Received", "Record receipt"], ["Rejected", "Reject"]],
  Received: [["Refunded", "Record refund"]],
};
const field = "mt-1 w-full rounded-md border border-control bg-white px-3 py-2";
const returnPriority = { Requested: 0, Approved: 1, Received: 2 };

function ReturnReview({ order, request, onUpdated }) {
  const [action, setAction] = useState("");
  const [note, setNote] = useState("");
  const [restock, setRestock] = useState(false);
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (!action || busy) return;
    setBusy(true);
    setError("");
    try {
      const { data } = await adminApi.put(`/order/${order._id}/returns/${request._id}`, {
        status: action, note, restock, refundReference: reference,
      });
      onUpdated(data.order, action);
    } catch (error) {
      setError(error.response?.data?.message || "Unable to update this return. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="min-w-0 rounded-lg bg-white p-4 shadow sm:p-5">
      <div className="mb-4 border-b border-line pb-3 text-sm">
        <p className="wrap-anywhere font-medium">Order #{order._id}</p>
        <p className="wrap-anywhere text-muted">{[order.address?.name, order.user?.email, order.address?.phone].filter(Boolean).join(" · ")}</p>
        <p className="wrap-anywhere text-muted">{order.payment} payment{order.razorpayPaymentId && ` · ${order.razorpayPaymentId}`}</p>
      </div>
      <ReturnSummary request={request} items={order.items} />
      {request.restocked && <p className="mt-3 text-sm text-success">Returned items added back to stock.</p>}
      {actions[request.status] && !action && (
        <div className="mt-4 flex flex-wrap gap-2">
          {actions[request.status].map(([status, label]) => (
            <button key={status} type="button" onClick={() => { setNote(""); setError(""); setAction(status); }} className={`${status === "Rejected" ? "button-secondary" : "button-primary"} rounded-md px-3 py-2 text-sm font-medium`}>{label}</button>
          ))}
        </div>
      )}
      {action && (
        <form onSubmit={submit} className="mt-4 rounded-lg border border-line p-3">
          <fieldset disabled={busy} className="min-w-0 space-y-3 disabled:opacity-70">
            <legend className="font-semibold">{actions[request.status].find(([status]) => status === action)[1]}</legend>
            {action === "Refunded" ? (
              <>
                <p className="text-sm text-muted">
                  {order.payment === "Online"
                    ? `Issue ${refundAmount(request.refundMinor)} against this payment in Razorpay first, then record the refund ID here.`
                    : `Send ${refundAmount(request.refundMinor)} via your agreed refund method first, then record the transaction reference here.`}
                </p>
                <label className="block text-sm font-medium">Refund reference
                  <input required value={reference} maxLength={100} onChange={(event) => setReference(event.target.value)} className={field} />
                </label>
              </>
            ) : (
              <>
                <label className="block text-sm font-medium">
                  {{ Approved: "Return shipping or pickup instructions", Rejected: "Rejection reason", Received: "Receipt note (optional)" }[action]}
                  <textarea rows={3} maxLength={600} required={action !== "Received"} value={note} onChange={(event) => setNote(event.target.value)} className={field} />
                </label>
                {action === "Received" && (
                  <label className="flex items-start gap-2 text-sm">
                    <input type="checkbox" checked={restock} onChange={(event) => setRestock(event.target.checked)} className="mt-0.5 size-4 shrink-0" />
                    Add the returned quantities to sellable stock after inspection
                  </label>
                )}
              </>
            )}
            {error && <p role="alert" className="text-sm text-danger">{error}</p>}
            <div className="flex flex-wrap gap-2">
              <button type="submit" className="button-primary rounded-md px-3 py-2 text-sm font-semibold">{busy ? "Saving…" : "Save update"}</button>
              <button type="button" onClick={() => setAction("")} className="button-secondary rounded-md px-3 py-2 text-sm">Cancel</button>
            </div>
          </fieldset>
        </form>
      )}
    </article>
  );
}

export default function AdminReturns({ onOrderUpdated }) {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState("Open");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    adminApi.get("/order/returns", { signal: controller.signal })
      .then(({ data }) => setOrders(data))
      .catch(() => { if (!controller.signal.aborted) setError("Unable to load returns. Try refreshing."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [version]);

  const entries = orders.flatMap((order) => order.returnRequests.map((request) => ({ order, request })))
    .filter(({ request }) => filter === "All" || openReturnStatuses.includes(request.status))
    .sort((a, b) => (returnPriority[a.request.status] ?? 3) - (returnPriority[b.request.status] ?? 3)
      || b.request.history.at(-1).at.localeCompare(a.request.history.at(-1).at));

  function updateOrder(order, status) {
    setOrders((current) => current.map((item) => item._id === order._id ? order : item));
    setMessage(`Return marked ${status.toLowerCase()}.`);
    onOrderUpdated(order);
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Customer returns</h2>
        <button type="button" disabled={loading} onClick={() => { setLoading(true); setError(""); setMessage(""); setVersion((value) => value + 1); }} className="button-secondary rounded-md px-3 py-2 text-sm disabled:opacity-50">Refresh returns</button>
      </div>
      <div role="group" aria-label="Filter returns" className="flex flex-wrap gap-2">
        {["Open", "All"].map((label) => (
          <button key={label} type="button" aria-pressed={filter === label} onClick={() => setFilter(label)} className={`${filter === label ? "button-primary" : "button-secondary"} rounded-md px-3 py-2 text-sm`}>{label === "All" ? "All returns" : "Open returns"}</button>
        ))}
      </div>
      {message && <p role="status" className="rounded-md bg-success-soft p-3 text-sm text-success">{message}</p>}
      {error && <p role="alert" className="text-danger">{error}</p>}
      {loading && <p role="status">Loading returns…</p>}
      {!loading && !error && !entries.length && <p className="rounded-md bg-white p-4 text-muted">{filter === "All" ? "No returns yet." : "No open returns."}</p>}
      {!loading && entries.map(({ order, request }) => (
        <ReturnReview key={`${request._id}-${request.status}`} order={order} request={request} onUpdated={updateOrder} />
      ))}
    </section>
  );
}
