// src/components/HeroCarousel.jsx
import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { getId } from '../utils/format';

const getSlideKey = (slide, fallback) => getId(slide) ?? fallback;

const slideVariants = {
  enter: ({ dir, flow }) => ({ x: `${flow * dir * -100}%`, opacity: 0 }),
  center: { x: '0%', opacity: 1 },
  exit: ({ dir, flow }) => ({ x: `${flow * dir * 100}%`, opacity: 0 }),
};

const ChevronIcon = ({ side }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="size-5"
    aria-hidden="true"
  >
    <path d={side === 'left' ? 'M15 18l-6-6 6-6' : 'M9 18l6-6-6-6'} />
  </svg>
);

export default function HeroCarousel({
  slides = [],
  interval = 6000,
  autoPlay = true,
  direction = 'ltr',
  onCtaClick,
}) {
  const safeSlides = Array.isArray(slides) ? slides : [];
  const count = safeSlides.length;
  const [[index, dir], setPage] = useState([0, 1]);
  const [paused, setPaused] = useState(false);
  const flow = direction === 'rtl' ? -1 : 1;

  const go = useCallback(
    (step) => {
      if (count < 2) return;
      setPage(([prev]) => {
        const normalizedPrev = ((prev % count) + count) % count;
        return [(normalizedPrev + step + count) % count, step];
      });
    },
    [count]
  );

  const goTo = (targetIndex) => {
    setPage(([prev]) => {
      const normalizedPrev = count > 0 ? ((prev % count) + count) % count : 0;
      return [targetIndex, targetIndex >= normalizedPrev ? 1 : -1];
    });
  };

  useEffect(() => {
    if (!autoPlay || paused || count < 2) return;
    const timer = setInterval(() => go(1), interval);
    return () => clearInterval(timer);
  }, [autoPlay, paused, count, interval, go, index]);

  if (!count) return null;

  const current = ((index % count) + count) % count;
  const slide = safeSlides[current];
  const slideKey = getSlideKey(slide, current);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured offers"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(1);
        if (e.key === 'ArrowLeft') go(-1);
      }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="group relative isolate min-h-[340px] h-[360px] w-full select-none overflow-hidden rounded-2xl bg-slate-900 shadow-xl shadow-slate-900/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 sm:h-[400px] lg:h-[430px] lg:rounded-3xl"
    >
      <AnimatePresence initial={false} custom={{ dir, flow }}>
        <motion.div
          key={slideKey}
          custom={{ dir, flow }}
          variants={slideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          drag={count > 1 ? 'x' : false}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.15}
          onDragEnd={(_, { offset, velocity }) => {
            if (offset.x < -60 || velocity.x < -400) go(1);
            else if (offset.x > 60 || velocity.x > 400) go(-1);
          }}
          className={`absolute inset-0 cursor-grab bg-gradient-to-br ${
            slide.gradient || 'from-indigo-700 via-violet-700 to-fuchsia-700'
          } active:cursor-grabbing`}
        >
          {slide.image && (
            <>
              <img
                src={slide.image}
                alt={slide.alt ?? slide.title ?? ''}
                draggable={false}
                className="pointer-events-none absolute inset-0 size-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-black/10 md:bg-gradient-to-r md:from-black/85 md:via-black/50 md:to-black/5" />
            </>
          )}

          <div className="pointer-events-none absolute -right-32 -top-32 size-[28rem] rounded-full bg-white/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-40 left-10 size-96 rounded-full bg-black/20 blur-3xl" />

          <div className="relative z-10 flex h-full items-end md:items-center">
            <div className="w-full px-5 pb-16 pt-8 sm:px-10 md:px-16 md:pb-20 lg:px-20">
              <div className="max-w-2xl text-white">
                {slide.eyebrow && (
                  <motion.span
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3, duration: 0.5 }}
                    className="inline-flex items-center rounded-full border border-white/25 bg-white/15 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] backdrop-blur-md sm:text-xs"
                  >
                    {slide.eyebrow}
                  </motion.span>
                )}

                <motion.h2
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4, duration: 0.6 }}
                  className="mt-4 text-3xl font-extrabold leading-[1.05] tracking-tight drop-shadow-lg sm:text-4xl lg:text-6xl"
                >
                  {slide.title}
                </motion.h2>

                {slide.subtitle && (
                  <motion.p
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5, duration: 0.6 }}
                    className="mt-4 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base lg:text-lg"
                  >
                    {slide.subtitle}
                  </motion.p>
                )}

                {slide.cta && (
                  <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.6, duration: 0.6 }}
                    className="mt-6 sm:mt-8"
                  >
                    <button
                      type="button"
                      onClick={() => onCtaClick?.(slide)}
                      className="cursor-pointer rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-6 py-3 text-sm font-bold text-white shadow-xl shadow-orange-500/30 transition hover:-translate-y-0.5 hover:from-orange-600 hover:to-amber-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-7 sm:py-3.5"
                    >
                      {slide.cta}
                    </button>
                  </motion.div>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous slide"
            className="absolute left-4 top-1/2 z-20 hidden size-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/25 text-white opacity-0 backdrop-blur-md transition hover:scale-105 hover:bg-black/40 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-white group-hover:opacity-100 [@media(hover:none)]:opacity-90 md:flex"
          >
            <ChevronIcon side="left" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next slide"
            className="absolute right-4 top-1/2 z-20 hidden size-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/25 text-white opacity-0 backdrop-blur-md transition hover:scale-105 hover:bg-black/40 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-white group-hover:opacity-100 [@media(hover:none)]:opacity-90 md:flex"
          >
            <ChevronIcon side="right" />
          </button>
        </>
      )}

      {count > 1 && (
        <div className="absolute bottom-6 left-5 z-20 flex items-center gap-2 sm:left-10 md:left-16 lg:left-20">
          {safeSlides.map((s, i) => (
            <button
              key={getSlideKey(s, i)}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Go to slide ${i + 1}`}
              aria-current={i === current}
              className="relative h-1.5 cursor-pointer overflow-hidden rounded-full bg-white/30 transition-all duration-500 hover:bg-white/60"
              style={{ width: i === current ? 56 : 12 }}
            >
              {i === current && (
                <span
                  key={current}
                  className="absolute inset-0 origin-left rounded-full bg-white"
                  style={{
                    animation: `hero-progress ${interval}ms linear forwards`,
                    animationPlayState: autoPlay && !paused ? 'running' : 'paused',
                  }}
                />
              )}
            </button>
          ))}
        </div>
      )}

      {count > 1 && (
        <div className="absolute bottom-5 right-6 z-20 hidden text-sm font-medium tabular-nums text-white/80 sm:block lg:right-20">
          <span className="text-white">{String(current + 1).padStart(2, '0')}</span>
          <span className="mx-1.5 text-white/40">/</span>
          {String(count).padStart(2, '0')}
        </div>
      )}
    </section>
  );
}