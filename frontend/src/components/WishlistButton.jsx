import { useState } from "react";
import { HiHeart, HiOutlineHeart } from "react-icons/hi2";
import { api } from "../utils/api";

const WishlistButton = ({ product, className = "relative shrink-0" }) => {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      await api.put(`/user/wishlist/${product._id}`);
      setSaved(true);
    } catch (error) {
      setError(error.response?.data?.message || "Unable to save to wishlist.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={className}>
      <button
        type="button"
        aria-label={saved ? `${product.title} saved to wishlist` : `Save ${product.title} to wishlist`}
        aria-pressed={saved}
        onClick={save}
        disabled={saving || saved}
        className="grid size-9 place-items-center rounded-full border border-line bg-white text-brand shadow-sm hover:bg-brand-soft disabled:cursor-default"
      >
        {saved ? <HiHeart aria-hidden="true" className="size-5" /> : <HiOutlineHeart aria-hidden="true" className="size-5" />}
      </button>
      {error && <span role="status" className="absolute top-full right-0 z-10 mt-1 w-28 rounded bg-white p-1.5 text-xs text-danger shadow">{error}</span>}
      {saved && <span role="status" className="sr-only">Saved to wishlist.</span>}
    </div>
  );
};

export default WishlistButton;
