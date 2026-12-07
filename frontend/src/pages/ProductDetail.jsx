import { useParams, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import axios from "axios";
import WishlistButton from "../components/WishlistButton";
import { setData } from "../utils/localStorageHelper";
import { addProductToCart, createCartItem } from "../utils/productCart";
import { getProductImages } from "../utils/productImages";

const API_URL = import.meta.env.VITE_API_URL;

const ProductDetail = () => {
  const { id } = useParams();
  const nav = useNavigate();

  const [result, setResult] = useState(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    axios.get(`${API_URL}/product/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        setResult({ id, product: data });
        setSelectedImage(0);
        setSelectedSize(null);
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResult({ id, error: error.response?.status === 404 ? "Product not found." : "Unable to load this product." });
        }
      });
    return () => controller.abort();
  }, [id]);

  if (result?.id !== id) return <div className="p-6">Loading...</div>;
  if (result.error) return <div role="alert" className="p-6">{result.error}</div>;
  const { product } = result;
  const images = getProductImages(product);
  const hasGallery = images.length > 1;

  // 🔥 ADD TO CART
  const addCart = () => {
    if (product.sizes?.length && !selectedSize) {
      alert("Please select size");
      return;
    }
    alert(addProductToCart(product, selectedSize) ? "Added to cart" : "You’ve reached the available quantity for this product.");
  };

  // 🔥 BUY NOW
  const buyNow = () => {
    if (product.sizes?.length && !selectedSize) {
      alert("Please select size");
      return;
    }

    setData("cart", [createCartItem(product, selectedSize)]);
    nav("/checkout");
  };

  return (
    <div className="min-h-screen bg-canvas p-3 sm:p-5 md:p-10">
      <div className="grid min-w-0 gap-5 rounded bg-white p-4 shadow sm:p-6 md:grid-cols-2 md:gap-10">

        {/* LEFT IMAGE */}
        <div className={`flex min-w-0 ${hasGallery ? "flex-col items-center gap-3" : "justify-center"}`}>
          {images.length > 0 ? (
            <img
              src={images[selectedImage]}
              alt={hasGallery ? `${product.title}, image ${selectedImage + 1} of ${images.length}` : product.title}
              className={`max-h-[65vh] w-full max-w-sm object-contain ${hasGallery ? "aspect-square" : ""}`}
            />
          ) : (
            <p className="flex aspect-square w-full max-w-sm items-center justify-center rounded-lg bg-canvas text-sm text-muted">No product image</p>
          )}
          {hasGallery && (
            <div role="group" aria-label="Product images" className="flex w-full flex-wrap justify-center gap-2.5">
              {images.map((image, index) => (
                <button
                  key={image}
                  type="button"
                  aria-label={`Show product image ${index + 1}`}
                  aria-pressed={selectedImage === index}
                  onClick={() => setSelectedImage(index)}
                  className={`aspect-square w-14 overflow-hidden rounded-lg border-2 p-0.5 sm:w-16 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${selectedImage === index ? "border-brand bg-brand-soft" : "border-line bg-white hover:border-control"}`}
                >
                  <img src={image} alt="" className="size-full rounded-sm object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* RIGHT DETAILS */}
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-3">
            <h1 className="break-words text-xl font-bold sm:text-2xl">{product.title}</h1>
            <WishlistButton key={product._id} product={product} />
          </div>

          <p className="text-muted mt-2">
            ⭐ 3.8 | 11,000+ ratings
          </p>

          <p className="text-2xl font-bold mt-3">
            ₹{product.price}
          </p>

          {/* SIZE */}
          <p className={product.stock > 0 ? "mt-1 text-sm text-success" : "mt-1 text-sm text-danger"}>
            {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
          </p>

          {product.sizes?.length > 0 && (
            <div className="mt-6">
              <h3 className="font-semibold mb-2">Select Size</h3>

              <div className="flex gap-3 flex-wrap">
                {product.sizes.map((size, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={selectedSize === size}
                    onClick={() => setSelectedSize(size)}
                    className={`px-4 py-2 border rounded-full ${
                      selectedSize === size
                        ? "bg-brand text-white"
                        : ""
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* BUTTONS */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:gap-4">
            <button
              onClick={addCart}
              disabled={!Number.isInteger(product.stock) || product.stock < 1}
              className="min-h-11 w-full rounded button-secondary px-6 py-2 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              Add to Cart
            </button>

            <button
              onClick={buyNow}
              disabled={!Number.isInteger(product.stock) || product.stock < 1}
              className="min-h-11 w-full rounded button-primary px-6 py-2 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              Buy Now
            </button>
          </div>

          {/* DESCRIPTION */}
          <div className="mt-8">
            <h2 className="font-semibold text-lg mb-2">
              Product Description
            </h2>
            <p className="break-words text-muted">
              {product.description || "No description available"}
            </p>
          </div>

        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
