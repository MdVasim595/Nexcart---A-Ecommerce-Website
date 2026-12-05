const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  otpHash: { type: String, select: false },
  otpExpiresAt: { type: Date, select: false },
  otpAttempts: { type: Number, default: 0, select: false },
  isVerified: { type: Boolean, default: false },
   name: String,
  phone: String,

  addresses: [],
  wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
  orders: [],

  createdAt: {
    type: Date,
    default: Date.now,
  },

  payout: {
  accountName: String,
  bankName: String,
  accountNumber: String,
  ifsc: String,
  upi: String,
},
  walletReserved: { type: Number, default: 0, min: 0 },
  walletWithdrawn: { type: Number, default: 0, min: 0 },
});

module.exports = mongoose.model("User", userSchema);
