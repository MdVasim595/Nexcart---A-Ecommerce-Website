import { useId, useState } from "react";
import { Link } from "react-router-dom";
import { getData, setData } from "../utils/localStorageHelper";

const productId = (item) => String(item._id || item.id);
const itemQuantity = (item) => Number(item.quantity || 1);

function CartQuantity({ title, quantity, maximum, onChange }) {
  const [draft, setDraft] = useState(null);
  const limitId = useId();
  const overLimit = draft !== null && Number(draft) > maximum;

  function changeDraft(event) {
    const value = event.target.value;
    if (!/^\d*$/.test(value)) return;
    setDraft(value);
    const next = Number(value);
    if (next >= 1 && next <= maximum && next !== quantity) onChange(next);
  }

  function finishEdit() {
    if (draft) {
      const next = Math.max(1, Math.min(maximum, Number(draft)));
      if (next !== quantity) onChange(next);
    }
    setDraft(null);
  }

  function step(amount) {
    setDraft(null);
    onChange(quantity + amount);
  }

  return (
    <div className="col-start-2 min-w-0 text-sm sm:col-auto">
      <div className="flex flex-wrap items-center gap-2">
        <span>Qty</span>
        <div className="flex items-center gap-1">
          <button type="button" aria-label={`Decrease quantity for ${title}`} disabled={quantity <= 1} onClick={() => step(-1)} className="button-secondary size-11 shrink-0 rounded-md text-lg disabled:opacity-40">−</button>
          <input
            aria-label={`Quantity for ${title}`}
            aria-describedby={overLimit ? limitId : undefined}
            aria-invalid={overLimit || undefined}
            type="text"
            inputMode="numeric"
            enterKeyHint="done"
            value={draft ?? quantity}
            className="h-11 w-12 rounded-md border text-center tabular-nums"
            onChange={changeDraft}
            onBlur={finishEdit}
            onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
          />
          <button type="button" aria-label={`Increase quantity for ${title}`} disabled={quantity >= maximum} onClick={() => step(1)} className="button-secondary size-11 shrink-0 rounded-md text-lg disabled:opacity-40">+</button>
        </div>
      </div>
      {overLimit && <p id={limitId} role="status" className="mt-1 text-xs text-danger">Maximum available for this size is {maximum}.</p>}
    </div>
  );
}

const Cart = () => {
  const [cart, setCart] = useState(() => getData("cart"));
  const updateCart = (next) => { setCart(next); setData("cart", next); };
  const quantities = new Map();
  const subtotal = cart.reduce((sum, item) => {
    const id = productId(item);
    const quantity = itemQuantity(item);
    quantities.set(id, (quantities.get(id) ?? 0) + quantity);
    return sum + Number(item.price || 0) * quantity;
  }, 0);

  function updateQuantity(index, quantity) {
    updateCart(cart.map((item, rowIndex) => rowIndex === index ? { ...item, quantity } : item));
  }

  return (
    <div className="mx-auto max-w-5xl p-3 sm:p-5 md:p-6">
      <h1 className="mb-5 text-2xl font-bold">Your cart</h1>
      {!cart.length ? (
        <div className="rounded bg-white p-6 shadow">
          <p>Your cart is empty.</p>
          <Link to="/shop" className="mt-4 inline-block rounded button-primary px-5 py-2">Browse products</Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <section aria-label="Cart items" className="flex min-w-0 flex-col gap-3 lg:divide-y lg:divide-line lg:gap-0 lg:rounded-lg lg:bg-white lg:shadow">
            {cart.map((item, index) => {
              const quantity = itemQuantity(item);
              const otherSizes = quantities.get(productId(item)) - quantity;
              const stock = item.stock == null ? 99 : Number(item.stock);
              const maximum = Math.max(1, Math.min(99, stock) - otherSizes);
              return (
                <div key={`${productId(item)}-${item.selectedSize || "free"}-${index}`} className="grid grid-cols-[56px_minmax(0,1fr)] items-center gap-3 rounded bg-white p-3 shadow sm:grid-cols-[80px_minmax(0,1fr)_auto_auto] sm:gap-4 sm:p-4 lg:grid-cols-[112px_minmax(0,1fr)_auto_auto] lg:rounded-none lg:bg-transparent lg:p-5 lg:shadow-none lg:only:grow">
                  <img src={item.image} alt={item.title} className="size-14 object-contain sm:size-20 lg:size-28 lg:rounded-md lg:bg-canvas" />
                  <div className="min-w-0">
                    <h2 className="break-words font-semibold">{item.title}</h2>
                    {item.selectedSize && <p className="text-sm text-muted">Size: {item.selectedSize}</p>}
                    <p className="font-bold">₹{Number(item.price).toFixed(2)}</p>
                  </div>
                  <CartQuantity title={item.title} quantity={quantity} maximum={maximum} onChange={(next) => updateQuantity(index, next)} />
                  <button type="button" onClick={() => updateCart(cart.filter((_, rowIndex) => rowIndex !== index))} className="justify-self-start text-sm text-danger sm:justify-self-auto">Remove</button>
                </div>
              );
            })}
          </section>
          <aside className="rounded bg-white p-5 shadow lg:rounded-lg">
            <h2 className="mb-3 font-bold">Order summary</h2>
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>₹{subtotal.toFixed(2)}</span>
            </div>
            <Link to="/checkout" className="mt-5 block rounded button-primary py-3 text-center font-semibold">Continue to checkout</Link>
          </aside>
        </div>
      )}
    </div>
  );
};

export default Cart;
