// src/components/CategoryIcon.jsx
const common = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
};

const icons = {
  watch: () => (
    <>
      <rect x="7" y="6" width="10" height="12" rx="3" />
      <path d="M9 6l1-3h4l1 3M9 18l1 3h4l1-3M12 10v2l1.5 1" />
    </>
  ),
  power: () => (
    <>
      <rect x="4" y="6" width="14" height="14" rx="2" />
      <line x1="21" y1="10" x2="21" y2="14" />
      <path d="M12 9l-2 4h3l-2 4" />
    </>
  ),
  headphone: () => (
    <>
      <path d="M3 14v-2a9 9 0 0 1 18 0v2" />
      <rect x="3" y="14" width="4" height="6" rx="1.5" />
      <rect x="17" y="14" width="4" height="6" rx="1.5" />
    </>
  ),
  speaker: () => (
    <>
      <rect x="6" y="3" width="12" height="18" rx="2" />
      <circle cx="12" cy="14" r="3.5" />
      <circle cx="12" cy="7.5" r="1" />
    </>
  ),
  camera: () => (
    <>
      <path d="M3 8h4l2-3h6l2 3h4v11H3z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  phone: () => (
    <>
      <rect x="7" y="2" width="10" height="20" rx="2.5" />
      <line x1="11" y1="18" x2="13" y2="18" />
    </>
  ),
  tv: () => (
    <>
      <rect x="2" y="4" width="20" height="13" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </>
  ),
  computer: () => (
    <>
      <rect x="4" y="4" width="16" height="11" rx="2" />
      <path d="M2 19h20" />
    </>
  ),
  security: () => (
    <path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z" />
  ),
  default: () => (
    <>
      <path d="M21 8l-9-5-9 5v8l9 5 9-5z" />
      <path d="M3 8l9 5 9-5M12 13v9" />
    </>
  ),
};

// Order matters: the first keyword that matches wins.
const compiledRules = [
  ['watch', 'watch'],
  ['power', 'power'],
  ['headphone|earbud|earphone|audio', 'headphone'],
  ['speaker', 'speaker'],
  ['camera', 'camera'],
  ['phone|mobile', 'phone'],
  ['\\btv\\b|television', 'tv'],
  ['computer|laptop', 'computer'],
  ['security|cctv|lock', 'security'],
].map(([pattern, key]) => ({
  regex: new RegExp(pattern, 'i'),
  key,
}));

export function iconKeyFor(name = '') {
  const normalized = typeof name === 'string' ? name.trim() : '';
  if (!normalized) return 'default';
  const match = compiledRules.find(({ regex }) => regex.test(normalized));
  return match ? match.key : 'default';
}

export default function CategoryIcon({ name, className = 'size-5' }) {
  const renderPaths = icons[iconKeyFor(name)] ?? icons.default;
  return (
    <svg {...common} className={className}>
      {renderPaths()}
    </svg>
  );
}