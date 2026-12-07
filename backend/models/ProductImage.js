const mongoose = require("mongoose");

const productImageSchema = new mongoose.Schema({
  _id: String,
  contentType: { type: String, required: true },
  data: { type: Buffer, required: true },
}, { versionKey: false });

module.exports = mongoose.model("ProductImage", productImageSchema);
