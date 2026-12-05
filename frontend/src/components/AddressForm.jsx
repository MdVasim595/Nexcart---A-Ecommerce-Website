import { useState } from "react";

const AddressForm = ({ onSave, onClose }) => {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    house: "",
    area: "",
    pincode: "",
    city: "",
    state: "",
  });

  const handleSave = () => {
    if (Object.values(form).some((value) => !value.trim())) {
      return alert("Fill all required fields");
    }

    onSave(form);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/30">
    <section role="dialog" aria-modal="true" aria-labelledby="address-form-title" className="h-dvh w-full max-w-md overflow-y-auto bg-white p-4 shadow-lg sm:p-6">

      <h2 id="address-form-title" className="mb-4 text-lg font-bold">Add Delivery Address</h2>

      {Object.keys(form).map((key) => (
        <input
          key={key}
          placeholder={key}
          aria-label={key}
          value={form[key]}
          className="border p-2 w-full mb-2"
          onChange={(e) =>
            setForm({ ...form, [key]: e.target.value })
          }
        />
      ))}

      <button
        onClick={handleSave}
        className="button-primary w-full py-2 rounded mt-3"
      >
        Save Address
      </button>

      <button
        onClick={onClose}
        className="text-muted mt-2 w-full"
      >
        Cancel
      </button>
    </section>
    </div>
  );
};

export default AddressForm;
