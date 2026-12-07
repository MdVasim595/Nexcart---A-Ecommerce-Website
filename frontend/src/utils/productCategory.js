export function normalizeProductCategory(category) {
  const label = typeof category === "string" ? category.trim().replace(/\s+/g, " ") : "";
  return /^t[\s_-]*sh?irts?$/i.test(label) ? "Tshirt" : label;
}

export function productCategoryKey(category) {
  return normalizeProductCategory(category).toLowerCase();
}
