import { useEffect, useState } from "react";
import { api } from "../../utils/api";
import AddressForm from "../AddressForm";

const Address = () => {
  const [addresses, setAddresses] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/user/me")
      .then(({ data }) => setAddresses(Array.isArray(data.addresses) ? data.addresses : []))
      .catch((err) => setError(err.response?.data?.message || "Unable to load saved addresses"))
      .finally(() => setLoading(false));
  }, []);

  const saveAddresses = async (next) => {
    setSaving(true);
    setError("");
    try {
      await api.put("/user/update", { addresses: next });
      setAddresses(next);
      setShowForm(false);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save address");
    } finally { setSaving(false); }
  };

  if (loading) return <p>Loading addresses…</p>;
  return <section>
    <h2 className="mb-4 text-xl font-bold">Saved addresses</h2>
    {error && <p role="alert" className="mb-3 text-danger">{error}</p>}
    {!addresses.length && <p className="mb-3 text-muted">No saved addresses yet.</p>}
    <div className="space-y-3">{addresses.map((address, index) => <article key={`${address.phone}-${address.pincode}-${index}`} className="rounded bg-white p-4 shadow">
      <p className="font-semibold">{address.name} · {address.phone}</p>
      <p>{address.house}, {address.area}</p><p>{address.city}, {address.state} {address.pincode}</p>
      <button type="button" disabled={saving} onClick={() => saveAddresses(addresses.filter((_, i) => i !== index))} className="mt-2 text-sm text-danger">Remove address</button>
    </article>)}</div>
    <button type="button" disabled={saving || addresses.length >= 10} onClick={() => setShowForm(true)} className="mt-4 rounded button-primary px-4 py-2 disabled:opacity-50">Add address</button>
    {showForm && <AddressForm onSave={(address) => saveAddresses([...addresses, address])} onClose={() => setShowForm(false)} />}
  </section>;
};

export default Address;
