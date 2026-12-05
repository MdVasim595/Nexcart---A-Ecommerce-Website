import { getData, setData } from "./localStorageHelper";

export function createCartItem(product, selectedSize) {
  const id = String(product._id || product.id);
  return {
    _id: id,
    id,
    title: product.title,
    price: Number(product.price),
    image: product.image,
    stock: product.stock,
    quantity: 1,
    selectedSize: selectedSize ?? null,
  };
}

export function addProductToCart(product, selectedSize) {
  const cart = getData("cart");
  const item = createCartItem(product, selectedSize);
  const productRows = cart.filter((row) => String(row._id || row.id) === item.id);
  const quantity = productRows.reduce((total, row) => total + Number(row.quantity || 1), 0);
  if (quantity >= Math.min(product.stock, 99)) return false;

  const existing = productRows.find((row) => (row.selectedSize ?? null) === item.selectedSize);
  if (existing) {
    existing.quantity = Number(existing.quantity || 1) + 1;
  } else {
    cart.push(item);
  }
  setData("cart", cart);
  return true;
}
