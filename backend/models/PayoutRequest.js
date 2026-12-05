const mongoose = require("mongoose");

const payoutRequestSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  amount: { type: Number, required: true, min: 1 },
  destination: {
    type: new mongoose.Schema({
      accountName: String,
      bankName: String,
      accountNumber: String,
      ifsc: String,
      upi: String,
    }, { _id: false }),
    select: false,
  },
  status: { type: String, enum: ["Pending", "Paid", "Rejected"], default: "Pending", index: true },
  createdAt: { type: Date, default: Date.now },
  reviewedAt: Date,
});

module.exports = mongoose.model("PayoutRequest", payoutRequestSchema);
