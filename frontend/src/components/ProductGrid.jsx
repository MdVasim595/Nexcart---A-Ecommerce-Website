import ProductCard from "./ProductCard";

const ProductGrid = ({ products }) => (
  <div className="flex flex-wrap justify-center gap-3 lg:gap-2.5 [&>article]:basis-[calc((100%_-_0.75rem)/2)] sm:[&>article]:basis-[calc((100%_-_1.5rem)/3)] lg:[&>article]:basis-[calc((100%_-_1.875rem)/4)]">
    {products.map((product) => <ProductCard key={product._id} item={product} />)}
  </div>
);

export default ProductGrid;
