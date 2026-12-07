export function getProductImages(product) {
  return [...new Set([product.image, ...(product.images ?? [])].filter(Boolean))];
}
