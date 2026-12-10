import { useState } from "react";
import { api } from "../utils/api";
import ReturnSummary from "./ReturnSummary";
import { canRequestReturn, openReturnStatuses } from "../utils/returns";

const reasons = ["Damaged item", "Wrong item", "Size or fit issue", "Quality issue", "Other"];
const control = "mt-1 w-full rounded-md border border-control bg-white px-3 py-2";

export default function OrderReturns({ order, onChange }) {
  const [showForm, setShowForm] = useState(false);
  const [quantities, setQuantities] = useState({});
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const requests = order.returnRequests || [];
  const remaining = order.items.map((item, index) => requests
    .filter((request) => request.status === "Refunded")
    .reduce((left, request) => left - (request.items.find((row) => row.index === index)?.quantity || 0), Number(item.quantity || 1)));
  const eligible = canRequestReturn(order) && remaining.some((quantity) => quantity > 0);
  if (!eligible && !requests.length) return null;

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError("");
    const items = Object.entries(quantities)
      .filter(([, quantity]) => Number(quantity) > 0)
      .map(([index, quantity]) => ({ index: Number(index), quantity: Number(quantity) }));
    if (!items.length) {
      setError("Choose a quantity for at least one item.");
      return;
    }
    setBusy(true);
    try {
      const { data } = await api.post(`/order/${order._id}/returns`, { items, reason, details });
      onChange(data.order);
      setShowForm(false);
      setQuantities({});
      setReason("");
      setDetails("");
      setMessage("Return request submitted.");
    } catch (error) {
      setError(error.response?.data?.message || "Unable to submit the return. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="returns" className="scroll-mt-4 rounded-lg bg-white p-4 shadow sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Returns &amp; refunds</h2>
        {eligible && !showForm && <button type="button" onClick={() => { setMessage(""); setShowForm(true); }} className="button-secondary rounded-md px-4 py-2 text-sm font-medium">Request a return</button>}
      </div>
      {message && <p role="status" className="mt-3 rounded-md bg-success-soft p-3 text-sm text-success">{message}</p>}
      {requests.some(({ status }) => openReturnStatuses.includes(status)) && (
        <p className="mt-2 text-sm text-muted">You can request another return for this order once the current one closes.</p>
      )}
      {showForm && eligible && (
        <form onSubmit={submit} className="mt-4 rounded-lg border border-line p-3 sm:p-4">
          <fieldset disabled={busy} className="min-w-0 space-y-4 disabled:opacity-70">
            <legend className="font-semibold">Select the items and quantities to return</legend>
            {remaining.map((quantity, index) => quantity > 0 && (
              <label key={index} className="flex items-center justify-between gap-3 text-sm">
                <span className="min-w-0 wrap-anywhere">{order.items[index].title}{order.items[index].selectedSize && ` · ${order.items[index].selectedSize}`}</span>
                <input aria-label={`Return quantity for ${order.items[index].title} ${order.items[index].selectedSize || ""}`.trim()} type="number" inputMode="numeric" min="0" max={quantity} value={quantities[index] ?? "0"} onChange={(event) => setQuantities({ ...quantities, [index]: event.target.value })} className="w-16 shrink-0 rounded-md border px-2 py-2 text-center" />
              </label>
            ))}
            <label className="block text-sm font-medium">Reason
              <select required value={reason} onChange={(event) => setReason(event.target.value)} className={control}>
                <option value="">Choose a reason</option>
                {reasons.map((option) => <option key={option}>{option}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium">{reason === "Other" ? "Details" : "Details (optional)"}
              <textarea rows={3} maxLength={600} required={reason === "Other"} value={details} onChange={(event) => setDetails(event.target.value)} className={control} />
            </label>
            {error && <p role="alert" className="text-sm text-danger">{error}</p>}
            <div className="flex flex-wrap gap-2">
              <button type="submit" className="button-primary rounded-md px-4 py-2 text-sm font-semibold">{busy ? "Submitting…" : "Submit return request"}</button>
              <button type="button" onClick={() => { setError(""); setShowForm(false); }} className="button-secondary rounded-md px-4 py-2 text-sm">Cancel</button>
            </div>
          </fieldset>
        </form>
      )}
      {requests.length > 0 && (
        <div className="mt-4 space-y-3">
          {[...requests].reverse().map((request) => (
            <article key={request._id} className="rounded-lg border border-line p-3 sm:p-4">
              <ReturnSummary request={request} items={order.items} />
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
