// src/components/HeaderCarousel.jsx
// Continuous right-to-left announcement ticker. Messages come from the store.

export default function HeaderCarousel({ messages = [], speed = 35 }) {
  const list = (Array.isArray(messages) ? messages : [])
    .map((m) => (typeof m === 'string' ? m : m?.text)?.trim())
    .filter(Boolean);

  if (!list.length) return null;

  const durationSeconds =
    typeof speed === 'number' && Number.isFinite(speed) && speed > 0 ? speed : 35;

  // Repeat short lists so each half fills wide screens seamlessly.
  const repeats = Math.max(1, Math.ceil(6 / list.length));
  const group = Array.from({ length: repeats }, () => list).flat();

  const renderGroup = (hidden) => (
    <div className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {group.map((text, i) => (
        <span key={`${i}-${text}`} className="flex items-center whitespace-nowrap">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-100 sm:text-[13px]">
            {text}
          </span>
          <span className="mx-6 text-xs text-orange-400" aria-hidden="true">
            ◆
          </span>
        </span>
      ))}
    </div>
  );

  return (
    <section
      aria-label="Announcements"
      className="relative w-full overflow-hidden border-b border-slate-800 bg-slate-900 py-2 text-white"
    >
      <div
        className="flex w-max animate-marquee hover:[animation-play-state:paused] motion-reduce:animate-none"
        style={{ animationDuration: `${durationSeconds}s` }}
      >
        {renderGroup(false)}
        {renderGroup(true)}
      </div>
    </section>
  );
}
