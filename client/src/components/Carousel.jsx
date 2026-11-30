import { useState, useEffect, useRef } from "react";

const BANNERS = [
  { id: 1, image: "/carousel/1.jpg", alt: "Banner 1" },
  { id: 2, image: "/carousel/2.jpg", alt: "Banner 2" },
  { id: 3, image: "/carousel/3.jpg", alt: "Banner 3" },
  { id: 4, image: "/carousel/4.jpg", alt: "Banner 4" },
  { id: 5, image: "/carousel/5.jpg", alt: "Banner 5" },
  { id: 6, image: "/carousel/6.jpg", alt: "Banner 6" },
  { id: 7, image: "/carousel/7.jpg", alt: "Banner 7" },
];

export default function Carousel() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(true);
  const touchStartX = useRef(0);
  const touchEndX = useRef(0);

  const slides = [...BANNERS, BANNERS[0]];

  useEffect(() => {
    const timer = setInterval(() => {
      setIsTransitioning(true);
      setCurrentIndex((prev) => prev + 1);
    }, 4000);

    return () => clearInterval(timer);
  }, []);

  const handleTransitionEnd = () => {
    if (currentIndex === slides.length - 1) {
      setIsTransitioning(false);
      setCurrentIndex(0);
    }
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const distance = touchStartX.current - touchEndX.current;
    if (distance > 50) {
      setIsTransitioning(true);
      setCurrentIndex((prev) => (prev >= slides.length - 1 ? 0 : prev + 1));
    } else if (distance < -50 && currentIndex > 0) {
      setIsTransitioning(true);
      setCurrentIndex((prev) => prev - 1);
    }
    touchStartX.current = 0;
    touchEndX.current = 0;
  };

  const activeDot = currentIndex % BANNERS.length;

  return (
    <div
      className="relative w-full h-[240px] sm:h-[380px] md:h-[460px] lg:h-[520px] overflow-hidden bg-neutral-900 select-none"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Edge-to-Edge Smooth Sliding Track */}
      <div
        onTransitionEnd={handleTransitionEnd}
        className={`flex w-full h-full ${
          isTransitioning
            ? "transition-transform duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
            : ""
        }`}
        style={{ transform: `translateX(-${currentIndex * 100}%)` }}
      >
        {slides.map((slide, index) => (
          <div
            key={`${slide.id}-${index}`}
            className="w-full h-full flex-shrink-0"
          >
            <img
              src={slide.image}
              alt={slide.alt}
              className="w-full h-full object-cover object-center"
              draggable="false"
            />
          </div>
        ))}
      </div>

      {/* Subtle Bottom Shadow for Dot Contrast */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/40 to-transparent" />

      {/* Brand-Matched Progress Dots */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
        {BANNERS.map((slide, idx) => (
          <span
            key={slide.id}
            className={`block h-1.5 rounded-full transition-all duration-500 ${
              idx === activeDot
                ? "w-6 bg-yellow-400 shadow-sm"
                : "w-1.5 bg-white/60"
            }`}
          />
        ))}
      </div>
    </div>
  );
}