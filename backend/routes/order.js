const router = require("express").Router();
const Order = require("../models/Order");
const { requireAuth, requireAdmin } = require("../middleware/auth");
const { priceItems, cleanCheckout } = require("../utils/orderPricing");
const { reserveInventory, releaseInventory } = require("../utils/inventory");

router.post("/create", requireAuth, async (req, res, next) => {
  try {
    if (req.body.payment && req.body.payment !== "COD") {
      return res.status(400).json({ message: "Online orders must be created through the payment API" });
    }
    const { items, total } = await priceItems(req.body.items);
    const checkout = cleanCheckout(req.body);
    await reserveInventory(items);
    let order;
    try {
      order = await Order.create({
        user: { id: req.auth.sub, email: req.auth.email }, items, ...checkout,
        payment: "COD", total, finalAmount: Number((total + checkout.margin).toFixed(2)), paymentStatus: "Pending", inventoryReserved: true,
      });
    } catch (error) {
      await releaseInventory(items);
      throw error;
    }
    return res.status(201).json({ message: "Order saved", order });
  } catch (error) {
    return next(error);
  }
});

router.get("/mine", requireAuth, async (req, res, next) => {
  try {
    return res.json(await Order.find({ "user.id": req.auth.sub }).sort({ date: -1 }));
  } catch (error) { return next(error); }
});

router.get("/", requireAdmin, async (_req, res, next) => {
  try { return res.json(await Order.find().sort({ date: -1 })); }
  catch (error) { return next(error); }
});

router.get("/stats/summary", requireAdmin, async (_req, res, next) => {
  try {
    const orders = await Order.find().lean();
    return res.json({
      totalOrders: orders.length,
      totalRevenue: orders.filter((o) => o.paymentStatus === "Paid").reduce((sum, o) => sum + (o.finalAmount || 0), 0),
      pending: orders.filter((o) => o.status === "Pending").length,
      delivered: orders.filter((o) => o.status === "Delivered").length,
    });
  } catch (error) { return next(error); }
});

router.put("/:id", requireAdmin, async (req, res, next) => {
  try {
    const allowed = ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"];
    if (!allowed.includes(req.body.status)) return res.status(400).json({ message: "Invalid order status" });
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (req.body.status === order.status) return res.json({ message: "Order status unchanged", order });
    const transitions = {
      Pending: ["Confirmed", "Cancelled"],
      Confirmed: ["Shipped", "Cancelled"],
      Shipped: ["Delivered"],
      Delivered: [],
      Cancelled: [],
    };
    if (!transitions[order.status]?.includes(req.body.status)) {
      return res.status(409).json({ message: `Cannot move an order from ${order.status} to ${req.body.status}` });
    }
    if (req.body.status === "Cancelled" && order.paymentStatus === "Paid") {
      return res.status(409).json({ message: "Paid orders must be refunded before cancellation" });
    }
    if (req.body.status === "Cancelled" && ["Shipped", "Delivered"].includes(order.status)) {
      return res.status(409).json({ message: "Shipped or delivered orders require a return flow" });
    }
    const previousStatus = order.status;
    const releaseStock = req.body.status === "Cancelled" && order.inventoryReserved;
    const update = { status: req.body.status };
    if (req.body.status === "Delivered" && order.payment === "COD" && order.paymentStatus === "Pending") update.paymentStatus = "Paid";
    if (releaseStock) {
      update.inventoryReserved = false;
      if (order.payment === "Online" && order.paymentStatus === "Pending") update.paymentStatus = "Failed";
    }
    const updated = await Order.findOneAndUpdate({ _id: order._id, status: previousStatus }, { $set: update }, { new: true, runValidators: true });
    if (!updated) return res.status(409).json({ message: "Order changed. Refresh and try again." });
    if (releaseStock) await releaseInventory(order.items);
    return res.json({ message: "Order status updated", order: updated });
  } catch (error) { return next(error); }
});

router.get("/:id", requireAuth, async (req, res, next) => {
  try {
    const query = req.auth.role === "admin" ? { _id: req.params.id } : { _id: req.params.id, "user.id": req.auth.sub };
    const order = await Order.findOne(query);
    if (!order) return res.status(404).json({ message: "Order not found" });
    return res.json(order);
  } catch (error) { return next(error); }
});

module.exports = router;
