const mongoose = require("mongoose");
const Product = require("../models/product");

const samples = [
  {
    _id: "692566305d4a8fb705f5bd81",
    title: "Everyday White Crew Neck",
    description: "A regular-fit cotton tee with a ribbed crew neckline and a clean, plain finish.",
    price: 499,
    sizes: ["S", "M", "L", "XL"],
    image: "https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=720&q=80",
  },
  {
    _id: "692566305d4a8fb705f5bd82",
    title: "Black Heavyweight Tee",
    description: "Dense cotton jersey gives this relaxed-fit tee a structured drape and a fuller sleeve.",
    price: 699,
    sizes: ["M", "L", "XL", "XXL"],
    image: "https://images.unsplash.com/photo-1610502778270-c5c6f4c7d575?auto=format&fit=crop&w=720&q=80",
  },
  {
    _id: "692566305d4a8fb705f5bd83",
    title: "Heather Grey Active Tee",
    description: "A lightweight crew neck with a relaxed cut for walks, workouts and everyday wear.",
    price: 599,
    sizes: ["S", "M", "L", "XL"],
    image: "https://images.unsplash.com/photo-1555295097-704fb87a85dc?auto=format&fit=crop&w=720&q=80",
  },
];

async function seedTshirts() {
  require("dotenv").config({ quiet: true });
  await mongoose.connect(process.env.MONGO_URI, { autoIndex: false, autoCreate: false, serverSelectionTimeoutMS: 8000 });

  const updates = [];
  for (const sample of samples) {
    const product = new Product({ ...sample, category: "Tshirt", stock: 10 });
    await product.validate();
    const { _id, ...fields } = product.toObject();
    updates.push({ updateOne: { filter: { _id }, update: { $setOnInsert: fields }, upsert: true } });
  }
  const result = await Product.bulkWrite(updates);
  console.log(`T-shirt catalog: ${result.upsertedCount} added, ${result.matchedCount} already present.`);
}

seedTshirts()
  .catch((error) => {
    console.error("Could not seed T-shirts:", error.name, error.code || "");
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
