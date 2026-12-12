// src/components/CategoryMarquee.jsx
import { Link } from 'react-router-dom';
import { getId } from '../utils/format';
import CategoryIcon from './CategoryIcon';

export default function CategoryMarquee({ categories = [], speed = 50 }) {
  const validCategories = Array.isArray(categories)
    ? categories.filter((c) => Boolean(getId(c) && c?.name))
    : [];

  if (!validCategories.length) return null;

  const durationSeconds =
    typeof speed === 'number' && Number.isFinite(speed) && speed > 0 ? speed : 50;

  // Repeat the list until one group is wide enough to fill wide screens.
  const repeats = Math.max(1, Math.ceil(8 / validCategories.length));
  const group = Array.from({ length: repeats }, () => validCategories).flat();

  const renderGroup = (hidden) => (
    <div
      className="flex shrink-0 items-center gap-4 pr-4"
      aria-hidden={hidden || undefined}
    >
      {group.map((c, i) => {
        const id = getId(c);
        return (
          <Link
            key={`${id}-${i}`}
            to={`/category/${id}`}
            tabIndex={hidden ? -1 : undefined}
            className="flex shrink-0 cursor-pointer items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-lg sm:gap-3 sm:px-5 sm:py-3"
          >
            <span className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-700 to-indigo-700 text-white shadow-md shadow-blue-700/25 sm:size-12">
              <CategoryIcon name={c.name} className="size-5 sm:size-6" />
            </span>
            <span className="whitespace-nowrap text-sm font-semibold text-slate-800 sm:text-base">
              {c.name}
            </span>
          </Link>
        );
      })}
    </div>
  );

  return (
    <div
      className="relative overflow-hidden py-2 [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]"
      style={{
        WebkitMaskImage:
          'linear-gradient(to right, transparent, black 6%, black 94%, transparent)',
      }}
    >
      <div
        className="flex w-max animate-marquee hover:[animation-play-state:paused] motion-reduce:animate-none"
        style={{ animationDuration: `${durationSeconds}s` }}
      >
        {renderGroup(false)}
        {renderGroup(true)}
      </div>
    </div>
  );
}