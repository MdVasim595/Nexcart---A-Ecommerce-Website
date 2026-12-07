const mongoose = require("mongoose");

const rememberedDeviceSchema = new mongoose.Schema({
  _id: String,
  user: { type: mongoose.Schema.Types.ObjectId, required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
}, { versionKey: false });

module.exports = mongoose.model("RememberedDevice", rememberedDeviceSchema);
