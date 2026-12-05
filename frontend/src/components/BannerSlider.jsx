import { useEffect, useState } from "react";
import { HiChevronLeft, HiChevronRight } from "react-icons/hi2";

const banners = [
  {
    img: "https://idaho-o.com/cdn/shop/files/SAVE_20250813_171048.jpg?v=1755188614&width=1600",
    // title: "Mega Fashion Sale",
  },
  {
    img: "https://images.unsplash.com/photo-1519389950473-47ba0277781c",
    title: "Electronics Deals",
  },
  {
    img: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7",
    title: "Home Essentials",
  },
];

const arrowButtonClass =
  "absolute top-1/2 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-white/30 bg-ink/75 text-white shadow-lg backdrop-blur-sm transition-colors hover:bg-white hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none md:size-12";

const BannerSlider = () => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(
      () => setIndex((prev) => (prev + 1) % banners.length),
      3000
    );
    return () => clearInterval(timer);
  }, []);

  const prev = () =>
    setIndex((index - 1 + banners.length) % banners.length);

  const next = () => setIndex((index + 1) % banners.length);

  return (
   <div className="relative h-52 overflow-hidden sm:h-72 md:h-[520px]">
      <img
        src={banners[index].img}
        className="w-full h-full object-cover"
      />

      {/* Overlay text */}
      <div className="absolute inset-0 flex items-center justify-center bg-ink/20 px-16 text-center">
        <h2 className="text-white text-2xl md:text-4xl font-bold">
          {banners[index].title}
        </h2>
      </div>

      {/* Buttons */}
      <button
        type="button"
        aria-label="Previous banner"
        onClick={prev}
        className={`${arrowButtonClass} left-3 md:left-6`}
      >
        <HiChevronLeft aria-hidden="true" className="size-5 md:size-6" />
      </button>

      <button
        type="button"
        aria-label="Next banner"
        onClick={next}
        className={`${arrowButtonClass} right-3 md:right-6`}
      >
        <HiChevronRight aria-hidden="true" className="size-5 md:size-6" />
      </button>
    </div>
  );
};

export default BannerSlider;
