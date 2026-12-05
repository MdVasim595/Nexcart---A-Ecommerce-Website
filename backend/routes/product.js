const router = require("express").Router();
const Product = require("../models/product");
const { requireAdmin } = require("../middleware/auth");
const { normalizeProductCategory, tshirtCategoryPattern } = require("../utils/productCategory");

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
    const allowed = ["title", "price", "stock", "description", "image", "category", "sizes", "featured"];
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

// DELETE PRODUCT
router.delete("/:id", requireAdmin, async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  res.json({ message: "Deleted" });
});

module.exports = router;
