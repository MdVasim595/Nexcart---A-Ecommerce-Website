const router = require("express").Router();
const User = require("../models/User");
const Order = require("../models/Order");
const { requireAuth, requireAdmin } = require("../middleware/auth");
const mongoose = require("mongoose");
const PayoutRequest = require("../models/PayoutRequest");

const availableBalance = (earned, withdrawn, reserved) => Math.max(0, Number((earned - withdrawn - reserved).toFixed(2)));

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.auth.sub).select("-otp -otpHash -otpExpiresAt -otpAttempts");
    if (!user) return res.status(404).json({ message: "User not found" });
    return res.json(user);
  } catch (error) { return next(error); }
});

router.delete("/me", requireAuth, async (req, res, next) => {
  try {
    const activeOrder = await Order.exists({ "user.id": req.auth.sub, status: { $in: ["Pending", "Confirmed", "Shipped"] } });
    if (activeOrder) return res.status(409).json({ message: "Complete or cancel active orders before deleting your account" });
    const pendingPayout = await PayoutRequest.exists({ user: req.auth.sub, status: "Pending" });
    if (pendingPayout) return res.status(409).json({ message: "Wait until your payout request is reviewed before deleting your account" });

    const [user, orders] = await Promise.all([
      User.findById(req.auth.sub).select("walletReserved walletWithdrawn"),
      Order.find({ "user.id": req.auth.sub, resell: true, status: "Delivered", paymentStatus: "Paid" }).select("margin").lean(),
    ]);
    if (!user) return res.status(404).json({ message: "User not found" });
    const earned = orders.reduce((sum, order) => sum + Number(order.margin || 0), 0);
    if (Number(Number(user.walletReserved || 0).toFixed(2)) > 0 || availableBalance(earned, Number(user.walletWithdrawn || 0), 0) > 0) {
      return res.status(409).json({ message: "Withdraw available reseller earnings before deleting your account" });
    }

    await Order.updateMany(
      { "user.id": req.auth.sub },
      { $set: {
        "user.email": "deleted-account@deleted.invalid",
        "address.name": "Deleted customer",
        "address.phone": "",
        "address.house": "",
        "address.area": "",
        "address.city": "",
        "address.state": "",
        "address.pincode": "",
      } }
    );
    await User.deleteOne({ _id: req.auth.sub });
    return res.json({ message: "Account deleted and order contact details anonymized" });
  } catch (error) { return next(error); }
});

router.put("/update", requireAuth, async (req, res, next) => {
  try {
    const update = {};
    if (typeof req.body.name === "string") update.name = req.body.name.trim().slice(0, 100);
    if (typeof req.body.phone === "string") update.phone = req.body.phone.trim().slice(0, 20);
    if (Array.isArray(req.body.addresses) && req.body.addresses.length <= 10) update.addresses = req.body.addresses;
    const user = await User.findByIdAndUpdate(req.auth.sub, { $set: update }, { new: true, runValidators: true }).select("-otpHash");
    return res.json(user);
  } catch (error) { return next(error); }
});

router.put("/payout", requireAuth, async (req, res, next) => {
  try {
    const payout = req.body.payout;
    if (!payout || typeof payout !== "object") return res.status(400).json({ message: "Invalid payout details" });
    const allowed = ["accountName", "bankName", "accountNumber", "ifsc", "upi"];
    const clean = Object.fromEntries(allowed.map((key) => [key, String(payout[key] || "").trim().slice(0, 100)]));
    const user = await User.findByIdAndUpdate(req.auth.sub, { $set: { payout: clean } }, { new: true, runValidators: true });
    if (!user) return res.status(404).json({ message: "User not found" });
    return res.json(user);
  } catch (error) { return next(error); }
});

router.get("/wishlist", requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.auth.sub).populate("wishlist").lean();
    return res.json((user?.wishlist || []).filter(Boolean));
  } catch (error) { return next(error); }
});

router.put("/wishlist/:productId", requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.productId)) return res.status(400).json({ message: "Invalid product" });
    const productId = new mongoose.Types.ObjectId(req.params.productId);
    const user = await User.findById(req.auth.sub).select("wishlist");
    if (!user) return res.status(404).json({ message: "User not found" });
    const exists = user.wishlist.some((id) => String(id) === String(productId));
    if (!exists) user.wishlist.push(productId);
    await user.save();
    return res.json({ saved: true });
  } catch (error) { return next(error); }
});

router.delete("/wishlist/:productId", requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.productId)) return res.status(400).json({ message: "Invalid product" });
    await User.updateOne({ _id: req.auth.sub }, { $pull: { wishlist: req.params.productId } });
    return res.json({ saved: false });
  } catch (error) { return next(error); }
});

router.get("/earnings", requireAuth, async (req, res, next) => {
  try {
    const [orders, user, requests] = await Promise.all([
      Order.find({ "user.id": req.auth.sub, resell: true }).select("margin status paymentStatus").lean(),
      User.findById(req.auth.sub).select("payout walletReserved walletWithdrawn"),
      PayoutRequest.find({ user: req.auth.sub }).sort({ createdAt: -1 }).lean(),
    ]);
    const total = orders.filter((order) => order.status === "Delivered" && order.paymentStatus === "Paid").reduce((sum, order) => sum + Number(order.margin || 0), 0);
    const pending = orders.filter((order) => order.status !== "Cancelled"
      && !["Failed", "Refunded"].includes(order.paymentStatus)
      && !(order.status === "Delivered" && order.paymentStatus === "Paid"))
      .reduce((sum, order) => sum + Number(order.margin || 0), 0);
    const withdrawn = Number(user?.walletWithdrawn || 0);
    const reserved = Number(user?.walletReserved || 0);
    return res.json({ total, pending, withdrawn, reserved, balance: availableBalance(total, withdrawn, reserved), payout: user?.payout || {}, requests });
  } catch (error) { return next(error); }
});

router.post("/payout-requests", requireAuth, async (req, res, next) => {
  try {
    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount < 1 || amount > 1000000 || amount !== Number(amount.toFixed(2))) {
      return res.status(400).json({ message: "Enter a valid withdrawal amount with up to two decimal places" });
    }
    const request = await mongoose.connection.transaction(async (session) => {
      const user = await User.findById(req.auth.sub).select("payout walletReserved walletWithdrawn").session(session).lean();
      const destination = user?.payout;
      if (!destination?.upi && (!destination?.accountNumber || !destination?.ifsc)) {
        throw Object.assign(new Error("Save valid UPI or bank payout details first"), { status: 400 });
      }
      const orders = await Order.find({ "user.id": req.auth.sub, resell: true, status: "Delivered", paymentStatus: "Paid" })
        .select("margin").session(session).lean();
      const earned = orders.reduce((sum, order) => sum + Number(order.margin || 0), 0);
      const reserved = Number(user.walletReserved || 0);
      const balance = availableBalance(earned, Number(user.walletWithdrawn || 0), reserved);
      if (amount > balance) {
        throw Object.assign(new Error("Withdrawal exceeds your available balance"), { status: 409 });
      }

      await User.updateOne({ _id: req.auth.sub }, { $inc: { walletReserved: amount } }, { session });
      const saved = await new PayoutRequest({ user: req.auth.sub, amount, destination }).save({ session });
      return { _id: saved._id, amount: saved.amount, status: saved.status, createdAt: saved.createdAt };
    });
    return res.status(201).json({ message: "Withdrawal request submitted", request });
  } catch (error) { return next(error); }
});

router.get("/admin/payout-requests", requireAdmin, async (_req, res, next) => {
  try {
    const requests = await PayoutRequest.find().select("+destination").populate("user", "email payout").sort({ createdAt: -1 }).lean();
    return res.json(requests.map(({ user, destination, ...request }) => ({
      ...request,
      user: user ? { _id: user._id, email: user.email } : null,
      destination: request.status === "Pending" ? destination || user?.payout : undefined,
    })));
  } catch (error) { return next(error); }
});

router.put("/admin/payout-requests/:id", requireAdmin, async (req, res, next) => {
  try {
    const status = req.body.status;
    if (!["Paid", "Rejected"].includes(status)) return res.status(400).json({ message: "Invalid payout decision" });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid payout request" });
    await mongoose.connection.transaction(async (session) => {
      const request = await PayoutRequest.findById(req.params.id).session(session);
      if (!request) throw Object.assign(new Error("Payout request not found"), { status: 404 });
      if (request.status === status) return;
      if (request.status !== "Pending") {
        throw Object.assign(new Error(`Payout was already marked ${request.status.toLowerCase()}`), { status: 409 });
      }

      const walletUpdate = { $inc: { walletReserved: -request.amount } };
      if (status === "Paid") walletUpdate.$inc.walletWithdrawn = request.amount;
      const result = await User.updateOne({ _id: request.user, walletReserved: { $gte: request.amount - 0.000001 } }, walletUpdate, { session });
      if (!result.matchedCount) {
        throw Object.assign(new Error("Reserved balance is missing for this payout"), { status: 409 });
      }
      await PayoutRequest.updateOne(
        { _id: request._id },
        { $set: { status, reviewedAt: new Date() }, $unset: { destination: 1 } },
        { session }
      );
    });
    return res.json({ message: `Payout marked ${status.toLowerCase()}` });
  } catch (error) { return next(error); }
});

router.get("/admin/all", requireAdmin, async (_req, res, next) => {
  try {
    const users = await User.find().select("-payout").sort({ createdAt: -1 }).lean();
    const data = await Promise.all(users.map(async (user) => {
      const orders = await Order.find({ "user.id": user._id }).lean();
      return { ...user, totalOrders: orders.length, totalSpend: orders.filter((o) => o.paymentStatus === "Paid").reduce((sum, o) => sum + (o.finalAmount || 0), 0) };
    }));
    return res.json(data);
  } catch (error) { return next(error); }
});

router.get("/admin/:email", requireAdmin, async (req, res, next) => {
  try {
    const user = await User.findOne({ email: String(req.params.email).toLowerCase() })
      .select("-otp -otpHash -otpExpiresAt -otpAttempts").lean();
    if (!user) return res.status(404).json({ message: "User not found" });
    const orders = await Order.find({ "user.id": user._id }).sort({ date: -1 }).lean();
    return res.json({ user: { ...user, payout: user.payout ?? null }, orders, totalOrders: orders.length, totalSpend: orders.filter((order) => order.paymentStatus === "Paid").reduce((sum, order) => sum + (order.finalAmount || 0), 0) });
  } catch (error) { return next(error); }
});

module.exports = router;
