const mongoose = require("mongoose");
const { normalizeProductCategory } = require("../utils/productCategory");

const productSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 200 },
  price: { type: Number, required: true, min: 0.01, max: 10000000 },
  stock: { type: Number, required: true, min: 0, max: 1000000, default: 0 },
  description: { type: String, maxlength: 5000 },
  image: { type: String, maxlength: 2000 },
  images: {
    type: [{ type: String, trim: true, minlength: 1, maxlength: 2000 }],
    default: undefined,
    validate: {
      validator: (images) => Array.isArray(images) && images.length <= 7 && images.every(Boolean),
      message: "A product can have up to 7 additional images",
    },
    castNonArrays: false,
  },
  category: { type: String, trim: true, maxlength: 100, set: normalizeProductCategory },
  sizes: [String],
  featured: {
  type: Boolean,
  default: false,
},
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Product", productSchema);
