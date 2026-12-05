import { Link } from "react-router-dom";
import WishlistButton from "./WishlistButton";

const price = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0 });

const ProductCard = ({ item }) => (
  <article className="relative isolate flex min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-white shadow-sm transition-shadow hover:shadow-md">
    <div className="relative aspect-[4/5] w-full shrink-0 overflow-hidden bg-canvas">
      <img
        src={item.image}
        alt={item.title}
        className="absolute inset-0 size-full object-cover"
        loading="lazy"
      />
      <WishlistButton product={item} className="absolute top-2 right-2 z-10" />
    </div>

    <div className="flex min-w-0 flex-1 flex-col gap-1 bg-white p-2.5 sm:gap-1.5 sm:p-3">
      <h2 className="line-clamp-2 break-words text-sm font-semibold leading-tight text-ink sm:text-base">{item.title}</h2>
      <p className="text-sm font-bold leading-tight text-brand sm:text-lg">{price.format(item.price)}</p>
      {item.description && <p className="line-clamp-1 break-words text-xs leading-tight text-muted sm:line-clamp-2 sm:text-sm">{item.description}</p>}
      <Link
        to={`/product/${item._id}`}
        className="button-primary mt-auto block shrink-0 rounded-lg px-2 py-2 text-center text-sm font-semibold after:absolute after:inset-0 after:content-['']"
      >
        Buy Now
      </Link>
    </div>
  </article>
);

export default ProductCard;
