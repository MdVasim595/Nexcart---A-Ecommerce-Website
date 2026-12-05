const tshirtCategoryPattern = /^\s*t[\s_-]*sh?irts?\s*$/i;

function normalizeProductCategory(category) {
  return typeof category === "string" && tshirtCategoryPattern.test(category) ? "Tshirt" : category;
}

module.exports = { normalizeProductCategory, tshirtCategoryPattern };
