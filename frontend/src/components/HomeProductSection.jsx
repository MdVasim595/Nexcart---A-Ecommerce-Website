import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { productCategoryKey } from "../utils/productCategory";

const HomeProductSection = ({ title, category, products }) => {
  const nav = useNavigate();
  const slider = useRef(null);
  const track = useRef(null);
  const repeat = useRef(null);
  const [canLoop, setCanLoop] = useState(false);

  const categoryKey = productCategoryKey(category);
  const featured = products
    .filter((product) => product.featured && (!categoryKey || productCategoryKey(product.category) === categoryKey))
    .slice(0, 12);

  useEffect(() => {
    const viewport = slider.current;
    const cards = track.current;
    const observer = new ResizeObserver(() => {
      setCanLoop(cards.offsetWidth > viewport.clientWidth);
    });

    observer.observe(viewport);
    observer.observe(cards);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!canLoop) return;

    const viewport = slider.current;
    const original = track.current;
    const copy = repeat.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const listeners = new AbortController();
    const options = { passive: true, signal: listeners.signal };
    let frame;
    let lastTime;
    let distance = 0;
    let autoPosition = viewport.scrollLeft;
    let activePointer = null;
    let resumeAt = 0;

    const pauseAfterInput = () => {
      resumeAt = performance.now() + 1500;
    };

    viewport.addEventListener("pointerdown", (event) => {
      activePointer = event.pointerId;
      pauseAfterInput();
    }, options);

    function releasePointer(event) {
      if (event.pointerId !== activePointer) return;
      activePointer = null;
      pauseAfterInput();
    }

    window.addEventListener("pointerup", releasePointer, options);
    window.addEventListener("pointercancel", releasePointer, options);
    viewport.addEventListener("scroll", () => {
      if (viewport.scrollLeft !== autoPosition) pauseAfterInput();
    }, options);

    function advance(time) {
      const elapsed = lastTime === undefined ? 0 : Math.min(time - lastTime, 50);
      lastTime = time;

      if (time >= resumeAt && activePointer === null && !viewport.matches(":focus-within")) {
        const loopWidth = copy.offsetLeft - original.offsetLeft;
        if (loopWidth > 0) {
          distance += elapsed * 0.032;
          const pixels = Math.floor(distance);
          if (pixels > 0) {
            viewport.scrollLeft = (viewport.scrollLeft + pixels) % loopWidth;
            autoPosition = viewport.scrollLeft;
            distance -= pixels;
          }
        }
      }

      frame = requestAnimationFrame(advance);
    }

    function updateMotion() {
      cancelAnimationFrame(frame);
      lastTime = undefined;
      if (!reducedMotion.matches) frame = requestAnimationFrame(advance);
    }

    reducedMotion.addEventListener("change", updateMotion, options);
    updateMotion();

    return () => {
      listeners.abort();
      cancelAnimationFrame(frame);
    };
  }, [canLoop]);

  const renderCards = (isCopy) => featured.map((product) => (
    <Link
      key={product._id}
      to={`/product/${product._id}`}
      tabIndex={isCopy ? -1 : undefined}
      className="w-40 flex-none rounded-xl bg-white shadow md:w-auto md:min-w-[260px] md:shrink"
    >
      <img
        src={product.image}
        alt=""
        className="h-[220px] w-full rounded-t-xl object-cover md:h-[320px]"
      />
      <div className="p-2">
        <p className="text-xs md:text-sm">{product.title}</p>
        <p className="font-semibold text-brand">₹{product.price}</p>
      </div>
    </Link>
  ));

  return (
    <section className="mt-8 px-4" aria-label={title}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{title}</h2>
        <button
          type="button"
          onClick={() => nav(categoryKey ? `/shop?category=${encodeURIComponent(category)}` : "/shop")}
          className="shrink-0 rounded-full button-primary px-4 py-1 text-sm"
        >
          View All
        </button>
      </div>
      <div
        ref={slider}
        className="relative flex overflow-x-auto pb-2 [scrollbar-width:none] md:gap-4 md:[scrollbar-width:auto]"
      >
        <div ref={track} className="flex shrink-0 gap-4 md:contents">
          {renderCards(false)}
        </div>
        {canLoop && (
          <div ref={repeat} aria-hidden="true" className="ml-4 flex shrink-0 gap-4 md:hidden motion-reduce:hidden">
            {renderCards(true)}
          </div>
        )}
      </div>
    </section>
  );
};

export default HomeProductSection;
