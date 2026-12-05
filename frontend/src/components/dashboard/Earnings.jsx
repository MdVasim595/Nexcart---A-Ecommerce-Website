import { useEffect, useState } from "react";
import { api } from "../../utils/api";

const emptyPayout = { accountName: "", bankName: "", accountNumber: "", ifsc: "", upi: "" };

const Earnings = () => {
  const [wallet, setWallet] = useState({ total: 0, pending: 0, withdrawn: 0, reserved: 0, balance: 0, requests: [] });
  const [form, setForm] = useState(emptyPayout);
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const withdrawalAmount = Number(amount);
  const maximumWithdrawal = Math.min(wallet.balance, 1000000);
  const validAmount = withdrawalAmount >= 1 && withdrawalAmount <= maximumWithdrawal
    && withdrawalAmount === Number(withdrawalAmount.toFixed(2));

  const load = async () => {
    try {
      const { data } = await api.get("/user/earnings");
      setWallet(data);
      setForm({ ...emptyPayout, ...data.payout });
      setError("");
    } catch (err) { setError(err.response?.data?.message || "Unable to load earnings"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const savePayout = async () => {
    setBusy(true); setError(""); setMessage("");
    try {
      const { data } = await api.put("/user/payout", { payout: form });
      if (!data?.payout) throw new Error("The server did not confirm the saved payout details.");
      setForm({ ...emptyPayout, ...data.payout });
      setMessage("Payout details saved.");
    }
    catch (err) { setError(err.response?.data?.message || "Unable to confirm that payout details were saved"); }
    finally { setBusy(false); }
  };

  const requestPayout = async () => {
    setBusy(true); setError(""); setMessage("");
    try {
      await api.post("/user/payout-requests", { amount: withdrawalAmount });
      setAmount(""); setMessage("Withdrawal request submitted for admin review."); await load();
    } catch (err) { setError(err.response?.data?.message || "Unable to submit request"); }
    finally { setBusy(false); }
  };

  if (loading) return <p>Loading earnings…</p>;
  return <section className="space-y-5">
    <h1 className="text-2xl font-bold">Earnings and payouts</h1>
    {error && <p role="alert" className="rounded bg-danger-soft p-3 text-danger">{error}</p>}
    {message && <p role="status" className="rounded bg-success-soft p-3 text-success">{message}</p>}
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-5">
      {[["Available", wallet.balance], ["Earned on delivered orders", wallet.total], ["Awaiting delivery or payment", wallet.pending], ["Withdrawal under review", wallet.reserved], ["Paid out", wallet.withdrawn]].map(([label, value]) => <div key={label} className="rounded bg-white p-4 shadow"><p className="text-sm text-muted">{label}</p><p className="mt-1 text-xl font-bold">₹{Number(value || 0).toFixed(2)}</p></div>)}
    </div>
    <div className="rounded bg-white p-5 shadow">
      <h2 className="mb-3 font-semibold">Payout details</h2>
      <div className="grid gap-3 md:grid-cols-2">
        <input value={form.accountName || ""} placeholder="Account holder name" className="rounded border p-2" onChange={(e) => setForm({ ...form, accountName: e.target.value })} />
        <input value={form.bankName || ""} placeholder="Bank name" className="rounded border p-2" onChange={(e) => setForm({ ...form, bankName: e.target.value })} />
        <input value={form.accountNumber || ""} placeholder="Account number" className="rounded border p-2" onChange={(e) => setForm({ ...form, accountNumber: e.target.value })} />
        <input value={form.ifsc || ""} placeholder="IFSC" className="rounded border p-2" onChange={(e) => setForm({ ...form, ifsc: e.target.value })} />
        <input value={form.upi || ""} placeholder="UPI ID (optional if bank details are complete)" className="rounded border p-2 md:col-span-2" onChange={(e) => setForm({ ...form, upi: e.target.value })} />
      </div>
      <button disabled={busy} type="button" onClick={savePayout} className="mt-3 rounded button-primary px-4 py-2 disabled:opacity-50">Save payout details</button>
    </div>
    <div className="rounded bg-white p-5 shadow">
      <h2 className="mb-3 font-semibold">Request a withdrawal</h2>
      <p className="mb-3 text-sm text-muted">Only paid reseller commissions from delivered orders are available. Payouts are reviewed by the store admin.</p>
      <div className="flex gap-2"><input type="number" min="1" max={maximumWithdrawal} step="0.01" value={amount} aria-label="Withdrawal amount" placeholder={`Amount (available ₹${Number(wallet.balance || 0).toFixed(2)})`} className="min-w-0 flex-1 rounded border p-2" onChange={(e) => setAmount(e.target.value)} /><button disabled={busy || !validAmount} type="button" onClick={requestPayout} className="rounded button-primary px-4 py-2 disabled:opacity-50">Submit</button></div>
      {amount && !validAmount && <p className="mt-2 text-sm text-danger">
        {maximumWithdrawal < 1 ? "Your available balance is below the ₹1 minimum." : `Enter ₹1 to ₹${maximumWithdrawal.toFixed(2)}, with up to two decimal places.`}
      </p>}
    </div>
    <div className="rounded bg-white p-5 shadow">
      <h2 className="mb-3 font-semibold">Withdrawal history</h2>
      {!wallet.requests?.length ? <p className="text-muted">No withdrawal requests yet.</p> : wallet.requests.map((request) => <div key={request._id} className="flex justify-between border-b py-2"><span>₹{Number(request.amount).toFixed(2)} · {new Date(request.createdAt).toLocaleDateString()}</span><span>{request.status}</span></div>)}
    </div>
  </section>;
};

export default Earnings;
