import { useState } from "react";
import { Link } from "react-router-dom";
import { getData, setData } from "../utils/localStorageHelper";

const Cart = () => {
  const [cart, setCart] = useState(() => getData("cart"));
  const updateCart = (next) => { setCart(next); setData("cart", next); };
  const subtotal = cart.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1), 0);

  return (
    <div className="mx-auto max-w-5xl p-3 sm:p-5 md:p-6">
      <h1 className="mb-5 text-2xl font-bold">Your cart</h1>
      {!cart.length ? <div className="rounded bg-white p-6 shadow"><p>Your cart is empty.</p><Link to="/shop" className="mt-4 inline-block rounded button-primary px-5 py-2">Browse products</Link></div> : (
        <div className="grid gap-6 md:grid-cols-[1fr_300px]"><div className="space-y-3">
          {cart.map((item, index) => <div key={`${item._id || item.id}-${item.selectedSize || "free"}-${index}`} className="grid grid-cols-[56px_minmax(0,1fr)] items-center gap-3 rounded bg-white p-3 shadow sm:grid-cols-[80px_minmax(0,1fr)_auto_auto] sm:gap-4 sm:p-4">
            <img src={item.image} alt={item.title} className="h-14 w-14 object-contain sm:h-20 sm:w-20" />
            <div className="min-w-0"><h2 className="break-words font-semibold">{item.title}</h2>{item.selectedSize && <p className="text-sm text-muted">Size: {item.selectedSize}</p>}<p className="font-bold">₹{Number(item.price).toFixed(2)}</p></div>
            <label className="col-start-2 text-sm sm:col-auto">Qty<input aria-label={`Quantity for ${item.title}`} type="number" min="1" max={Math.max(1, Number(item.stock || 1))} value={item.quantity || 1} className="ml-2 w-16 rounded border p-2" onChange={(event) => { const quantity = Math.max(1, Math.min(Number(item.stock || 99), Number(event.target.value) || 1)); updateCart(cart.map((row, rowIndex) => rowIndex === index ? { ...row, quantity } : row)); }} /></label>
            <button type="button" onClick={() => updateCart(cart.filter((_, rowIndex) => rowIndex !== index))} className="justify-self-start text-sm text-danger sm:justify-self-auto">Remove</button>
          </div>)}
        </div><aside className="h-fit rounded bg-white p-5 shadow"><h2 className="mb-3 font-bold">Order summary</h2><div className="flex justify-between"><span>Subtotal</span><span>₹{subtotal.toFixed(2)}</span></div><Link to="/checkout" className="mt-5 block rounded button-primary py-3 text-center font-semibold">Continue to checkout</Link></aside></div>
      )}
    </div>
  );
};

export default Cart;
