const Product = require("../models/product");

function quantitiesByProduct(items) {
  const quantities = new Map();
  for (const item of items || []) {
    const id = String(item.product || item._id || item.id || "");
    quantities.set(id, (quantities.get(id) || 0) + Number(item.quantity || 1));
  }
  return quantities;
}

async function reserveInventory(items) {
  const reserved = [];
  try {
    for (const [id, quantity] of quantitiesByProduct(items)) {
      const product = await Product.findOneAndUpdate(
        { _id: id, stock: { $gte: quantity } },
        { $inc: { stock: -quantity } },
        { new: true }
      ).select("_id");
      if (!product) {
        const error = new Error("Stock changed while checking out. Please refresh your cart.");
        error.status = 409;
        throw error;
      }
      reserved.push([id, quantity]);
    }
  } catch (error) {
    await Promise.all(reserved.map(([id, quantity]) => Product.updateOne({ _id: id }, { $inc: { stock: quantity } })));
    throw error;
  }
}

async function releaseInventory(items) {
  const updates = [...quantitiesByProduct(items)].map(([id, quantity]) =>
    Product.updateOne({ _id: id }, { $inc: { stock: quantity } })
  );
  await Promise.all(updates);
}

module.exports = { reserveInventory, releaseInventory };
