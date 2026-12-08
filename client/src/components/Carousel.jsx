import { useCallback, useEffect, useRef, useState } from "react";

const BANNERS = [
  { id: 1, image: "/carousel/1.jpg", alt: "Banner 1" },
  { id: 2, image: "/carousel/2.jpg", alt: "Banner 2" },
  { id: 3, image: "/carousel/3.jpg", alt: "Banner 3" },
  { id: 4, image: "/carousel/4.jpg", alt: "Banner 4" },
  { id: 5, image: "/carousel/5.jpg", alt: "Banner 5" },
  { id: 6, image: "/carousel/6.jpg", alt: "Banner 6" },
];

const COUNT = BANNERS.length;
const LAST = COUNT + 1;
const INTERVAL_MS = 5000;

const SLIDES = [BANNERS[COUNT - 1], ...BANNERS, BANNERS[0]];

export default function Carousel() {
  const [index, setIndex] = useState(1);
  const [animate, setAnimate] = useState(true);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const startX = useRef(null);

  const go = useCallback((i) => {
    setAnimate(true);
    setIndex(Math.max(0, Math.min(i, LAST)));
  }, []);

  useEffect(() => {
    const onChange = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);

  const paused = hovered || dragging || tabHidden;

  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(() => go(index + 1), INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [index, paused, go]);

  const handleTransitionEnd = (e) => {
    if (e.target !== e.currentTarget) return;
    if (index === 0) {
      setAnimate(false);
      setIndex(COUNT);
    } else if (index === LAST) {
      setAnimate(false);
      setIndex(1);
    }
  };

  /* ---------- Drag / swipe (touch + mouse) ---------- */

  const handlePointerDown = (e) => {
    if (e.target.closest("button")) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (index === 0 || index === LAST) return;
    startX.current = e.clientX;
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (startX.current === null) return;
    setDragX(e.clientX - startX.current);
  };

  const finishDrag = (e) => {
    if (startX.current === null) return;
    const dx = e.type === "pointercancel" ? 0 : e.clientX - startX.current;
    const threshold = Math.min(80, e.currentTarget.offsetWidth * 0.2);

    startX.current = null;
    setDragging(false);
    setDragX(0);

    if (dx < -threshold) go(index + 1);
    else if (dx > threshold) go(index - 1);
    else go(index);
  };

  const activeDot = (index - 1 + COUNT) % COUNT;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured banners"
      className="relative w-full h-auto sm:h-[380px] md:h-[460px] lg:h-[520px] overflow-hidden select-none touch-pan-y cursor-grab active:cursor-grabbing"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      {/* Sliding track */}
      <div
        onTransitionEnd={handleTransitionEnd}
        className={`flex items-center w-full sm:h-full will-change-transform ${
          animate && !dragging
            ? "transition-transform duration-[800ms] ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:duration-200"
            : ""
        }`}
        style={{
          transform: `translate3d(calc(${-index * 100}% + ${dragX}px), 0, 0)`,
        }}
      >
        {SLIDES.map((slide, i) => (
          <div
            key={`${slide.id}-${i}`}
            aria-hidden={i === 0 || i === LAST}
            className="w-full sm:h-full shrink-0"
          >
            <img
              src={slide.image}
              alt={slide.alt}
              decoding="async"
              draggable="false"
              className="block w-full h-auto sm:h-full sm:object-cover object-center"
            />
          </div>
        ))}
      </div>

      {/* Bottom shadow for dot contrast */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 sm:h-20 bg-gradient-to-t from-black/40 to-transparent" />

      {/* Dots (clickable) */}
      <div className="absolute bottom-1 sm:bottom-2 left-1/2 -translate-x-1/2 flex items-center">
        {BANNERS.map((banner, i) => (
          <button
            key={banner.id}
            type="button"
            onClick={() => go(i + 1)}
            aria-label={`Go to banner ${i + 1}`}
            aria-current={i === activeDot ? "true" : undefined}
            className="px-[3px] py-2 cursor-pointer"
          >
            <span
              className={`block h-1.5 rounded-full transition-all duration-500 ${
                i === activeDot
                  ? "w-6 bg-yellow-400 shadow-sm"
                  : "w-1.5 bg-white/60"
              }`}
            />
          </button>
        ))}
      </div>
    </section>
  );
}
