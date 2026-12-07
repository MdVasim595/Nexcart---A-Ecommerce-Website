const express = require("express");
const { createHash } = require("node:crypto");
const router = express.Router();
const Product = require("../models/product");
const ProductImage = require("../models/ProductImage");
const { requireAdmin } = require("../middleware/auth");
const { normalizeProductCategory, tshirtCategoryPattern } = require("../utils/productCategory");

function getImageType(data) {
  if (!Buffer.isBuffer(data)) return null;
  if (data.length >= 33 && data.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))
    && data.toString("ascii", 12, 16) === "IHDR") return "image/png";
  if (data.length >= 12 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff
    && data[data.length - 2] === 0xff && data[data.length - 1] === 0xd9) return "image/jpeg";
  if (data.length >= 20 && data.toString("ascii", 0, 4) === "RIFF"
    && data.toString("ascii", 8, 12) === "WEBP"
    && ["VP8 ", "VP8L", "VP8X"].includes(data.toString("ascii", 12, 16))) return "image/webp";
  if (data.length >= 14 && ["GIF87a", "GIF89a"].includes(data.toString("ascii", 0, 6))
    && data[data.length - 1] === 0x3b) return "image/gif";
  return null;
}

router.post("/images", requireAdmin, express.raw({
  type: "application/octet-stream",
  limit: "5mb",
  inflate: false,
}), async (req, res) => {
  const data = req.body;
  const contentType = getImageType(data);
  if (!contentType) return res.status(415).json({ message: "Upload a JPG, PNG, WebP or GIF image." });

  const id = createHash("sha256").update(data).digest("hex");
  // Keep URLs stable for saved carts and order snapshots after a product is edited.
  await ProductImage.updateOne(
    { _id: id },
    { $setOnInsert: { data, contentType } },
    { upsert: true },
  );
  return res.status(201).json({ path: `${req.baseUrl}/images/${id}` });
});

router.get("/images/:id", async (req, res) => {
  if (!/^[a-f0-9]{64}$/.test(req.params.id)) {
    return res.status(404).json({ message: "Image not found" });
  }
  const image = await ProductImage.findById(req.params.id);
  if (!image) return res.status(404).json({ message: "Image not found" });

  return res.set({
    "Content-Type": image.contentType,
    "Cross-Origin-Resource-Policy": "cross-origin",
    "Cache-Control": "public, max-age=31536000, immutable",
  }).send(image.data);
});

// ADD PRODUCT
router.post("/add", requireAdmin, async (req, res, next) => {
  try {
    const product = new Product(req.body);
    await product.save();
    res.status(201).json({ message: "Product added", product });
  } catch (error) {
    next(error);
  }
});

router.put("/:id", requireAdmin, async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({ message: "Provide the product fields to update" });
    }
    const allowed = ["title", "price", "stock", "description", "image", "images", "category", "sizes", "featured"];
    const update = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowed.includes(key)));
    const product = await Product.findByIdAndUpdate(req.params.id, { $set: update }, { new: true, runValidators: true });
    if (!product) return res.status(404).json({ message: "Product not found" });
    return res.json({ message: "Product updated", product });
  } catch (error) { return next(error); }
});

// GET ALL PRODUCTS
router.get("/", async (req, res) => {
  const category = typeof req.query.category === "string" ? req.query.category.trim() : "";
  let filter = {};
  if (category) {
    filter = { category: normalizeProductCategory(category) === "Tshirt" ? tshirtCategoryPattern : category };
  }
  const products = await Product.find(filter).sort({ createdAt: -1 });
  res.json(products);
});

router.get("/:id", async (req, res) => {
  if (!/^[a-f0-9]{24}$/i.test(req.params.id)) {
    return res.status(404).json({ message: "Product not found" });
  }
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: "Product not found" });
  return res.json(product);
});

// DELETE PRODUCT
router.delete("/:id", requireAdmin, async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  res.json({ message: "Deleted" });
});

module.exports = router;
