import { useEffect, useRef, useState } from "react";
import { adminApi } from "../utils/api";
import { getProductImages } from "../utils/productImages";

const maxImages = 8;
const maxFileBytes = 5 * 1024 * 1024;
const fileTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const inputClass = "mt-1 w-full rounded-md border px-3 py-2";

function productFields(product) {
  return {
    title: product?.title ?? "",
    price: product?.price ?? "",
    stock: product?.stock ?? 0,
    category: product?.category ?? "",
    description: product?.description ?? "",
    sizes: product?.sizes?.join(", ") ?? "",
    featured: product?.featured ?? false,
  };
}

function readImageUrl(value) {
  const url = value.trim();
  if (!/^https?:\/\//i.test(url) || !URL.canParse(url) || url.length > 2000) {
    throw new Error("Enter a valid HTTP or HTTPS image URL.");
  }
  return url;
}

export default function AdminProductForm({ product, onSaved, onCancel, onSavingChange }) {
  const [fields, setFields] = useState(() => productFields(product));
  const [images, setImages] = useState(() => product ? getProductImages(product).map((src) => ({ src })) : []);
  const [imageUrl, setImageUrl] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const previews = useRef(new Set());
  const uploaded = useRef(new WeakMap());

  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  function changeField(event) {
    const { name, type, value, checked } = event.target;
    setFields((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  }

  function addFiles(event) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;
    if (images.length + files.length > maxImages) {
      setError(`You can add up to ${maxImages} images.`);
      return;
    }
    if (files.some((file) => (file.type && !fileTypes.includes(file.type)) || !file.size || file.size > maxFileBytes)) {
      setError("Choose JPG, PNG, WebP or GIF images up to 5 MB each.");
      return;
    }
    const entries = files.map((file) => {
      const src = URL.createObjectURL(file);
      previews.current.add(src);
      return { src, file };
    });
    setImages((current) => [...current, ...entries]);
    setError("");
  }

  function withImageUrl() {
    if (!imageUrl.trim()) return images;
    const src = readImageUrl(imageUrl);
    if (images.some((entry) => entry.src === src)) return images;
    if (images.length >= maxImages) throw new Error(`You can add up to ${maxImages} images.`);
    return [...images, { src }];
  }

  function addImageUrl() {
    try {
      setImages(withImageUrl());
      setImageUrl("");
      setError("");
    } catch (error) {
      setError(error.message);
    }
  }

  function removeImage(entry) {
    if (entry.file) {
      URL.revokeObjectURL(entry.src);
      previews.current.delete(entry.src);
    }
    setImages((current) => current.filter((image) => image !== entry));
  }

  async function save(event) {
    event.preventDefault();
    if (saving) return;
    setError("");
    setSaving(true);
    onSavingChange(true);
    try {
      if (!fields.title.trim()) throw new Error("Enter a product title.");
      const entries = withImageUrl();
      const urls = await Promise.all(entries.map(async ({ src, file }) => {
        if (!file) return src;
        if (uploaded.current.has(file)) return uploaded.current.get(file);
        const upload = adminApi.post("/product/images", file, {
          headers: { "Content-Type": "application/octet-stream" },
          timeout: 60000,
        }).then(({ data }) => {
          const apiBase = new URL(adminApi.defaults.baseURL || "/", window.location.origin);
          return new URL(data.path, apiBase).href;
        }).catch((error) => {
          uploaded.current.delete(file);
          throw error;
        });
        uploaded.current.set(file, upload);
        return upload;
      }));

      const uniqueUrls = [...new Set(urls)];
      const initial = productFields(product);
      const payload = {
        ...fields,
        title: fields.title.trim(),
        price: Number(fields.price),
        stock: Number(fields.stock),
        sizes: fields.sizes.split(",").map((size) => size.trim()).filter(Boolean),
      };
      if (product) {
        for (const key of Object.keys(fields)) {
          if (String(fields[key]) === String(initial[key])) delete payload[key];
        }
      }
      if (!product || JSON.stringify(uniqueUrls) !== JSON.stringify(getProductImages(product))) {
        payload.image = uniqueUrls[0] ?? "";
        payload.images = uniqueUrls.slice(1);
      }
      if (product && !Object.keys(payload).length) {
        onCancel();
        return;
      }
      const { data } = product
        ? await adminApi.put(`/product/${product._id}`, payload)
        : await adminApi.post("/product/add", payload);
      onSaved(data.product, Boolean(product));
    } catch (error) {
      const message = error.response?.data?.message || (!error.isAxiosError && error.message);
      setError(error.response?.status === 413 ? "Each image must be 5 MB or smaller." : message || "Unable to save product. Try again.");
    } finally {
      setSaving(false);
      onSavingChange(false);
    }
  }

  return (
    <form onSubmit={save} className="mb-5 rounded-lg bg-white p-4 shadow sm:p-5">
      <h2 className="mb-4 text-lg font-bold">{product ? "Edit Product" : "Add Product"}</h2>
      {error && <p role="alert" className="mb-4 rounded-md bg-danger-soft p-3 text-sm text-danger">{error}</p>}
      <fieldset disabled={saving} className="space-y-4 disabled:opacity-70">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-medium">Title
            <input name="title" required maxLength={200} value={fields.title} onChange={changeField} className={inputClass} />
          </label>
          <label className="text-sm font-medium">Category
            <input name="category" list="product-categories" maxLength={100} value={fields.category} onChange={changeField} className={inputClass} />
          </label>
          <datalist id="product-categories"><option value="Tshirt" /></datalist>
          <label className="text-sm font-medium">Price (₹)
            <input name="price" type="number" required min="0.01" max="10000000" step="0.01" value={fields.price} onChange={changeField} className={inputClass} />
          </label>
          <label className="text-sm font-medium">Stock quantity
            <input name="stock" type="number" required min="0" max="1000000" step="1" value={fields.stock} onChange={changeField} className={inputClass} />
          </label>
        </div>
        <label className="block text-sm font-medium">Description
          <textarea name="description" rows={3} maxLength={5000} value={fields.description} onChange={changeField} className={inputClass} />
        </label>
        <label className="block text-sm font-medium">Sizes
          <input name="sizes" placeholder="S, M, L" value={fields.sizes} onChange={changeField} className={inputClass} />
        </label>
        <label className="flex items-center gap-2 text-sm font-medium">
          <input name="featured" type="checkbox" checked={fields.featured} onChange={changeField} />
          Featured
        </label>

        <div className="space-y-3 rounded-lg border border-line p-3 sm:p-4">
          <div>
            <h3 className="font-semibold">Product images</h3>
            <p className="text-sm text-muted">Up to 8 images, 5 MB each. The cover appears on product cards and opens first in the gallery.</p>
          </div>
          {images.length > 0 && (
            <ul className="flex flex-wrap gap-3">
              {images.map((entry, index) => (
                <li key={entry.src} className="w-26 overflow-hidden rounded-lg border border-line bg-white">
                  <img src={entry.src} alt={`Product preview ${index + 1}`} className="aspect-square w-full bg-canvas object-contain" />
                  <div className="flex flex-col gap-1 p-1.5 text-xs">
                    {index === 0 ? (
                      <span className="rounded bg-brand-soft px-2 py-1 text-center font-semibold text-brand">Cover</span>
                    ) : (
                      <button type="button" className="rounded px-1 py-1 text-brand hover:bg-brand-soft" aria-label={`Make image ${index + 1} the cover`} onClick={() => setImages([entry, ...images.filter((image) => image !== entry)])}>
                        Make cover
                      </button>
                    )}
                    <button type="button" className="rounded px-1 py-1 text-danger hover:bg-danger-soft" aria-label={`Remove image ${index + 1}`} onClick={() => removeImage(entry)}>Remove</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <label className="block text-sm font-medium">
            Upload images
            <input type="file" multiple accept={fileTypes.join(",")} onChange={addFiles} className="mt-1 block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-brand-soft file:px-3 file:py-2 file:font-semibold file:text-brand" />
          </label>
          <div className="flex flex-wrap items-end gap-2">
            <label className="min-w-0 flex-1 text-sm font-medium">Image URL
              <input type="url" maxLength={2000} placeholder="https://" value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} className={inputClass} />
            </label>
            <button type="button" onClick={addImageUrl} disabled={!imageUrl.trim()} className="button-secondary rounded-md px-3 py-2 text-sm disabled:opacity-50">Add URL</button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="button-primary rounded-md px-4 py-2 font-medium">
            {saving ? "Saving…" : product ? "Save Changes" : "Add Product"}
          </button>
          {product && <button type="button" onClick={onCancel} className="button-secondary rounded-md px-4 py-2">Cancel</button>}
        </div>
      </fieldset>
    </form>
  );
}
