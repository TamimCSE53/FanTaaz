// src/components/Footer.jsx
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { getId } from '../utils/format';
import logo from '../assets/logo.png';

const linkClass = 'transition hover:text-white';

// Replace placeholder WhatsApp/phone values with live contact details before launch.
const socials = [
  {
    label: 'Facebook',
    href: 'https://facebook.com/wasirexpress',
    hover: 'hover:bg-[#1877F2]',
    icon: (
      <path d="M14 8h3V4h-3c-2.2 0-4 1.8-4 4v2H8v4h2v8h4v-8h3l1-4h-4V8z" />
    ),
  },
  {
    label: 'LinkedIn',
    href: 'https://linkedin.com/company/wasirexpress',
    hover: 'hover:bg-[#0A66C2]',
    icon: (
      <>
        <path d="M4 9h4v12H4zM6 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4z" />
        <path d="M10 9h4v2c.6-1.1 2-2.3 4.2-2.3C22 8.7 22 11.5 22 14.6V21h-4v-5.7c0-1.4 0-3.2-2-3.2s-2.3 1.5-2.3 3.1V21h-4V9z" />
      </>
    ),
  },
  {
    label: 'YouTube',
    href: 'https://youtube.com/@wasirexpress',
    hover: 'hover:bg-[#FF0000]',
    icon: (
      <>
        <path d="M22 8.2a2.7 2.7 0 0 0-1.9-1.9C18.4 5.8 12 5.8 12 5.8s-6.4 0-8.1.5A2.7 2.7 0 0 0 2 8.2 28 28 0 0 0 1.5 12 28 28 0 0 0 2 15.8a2.7 2.7 0 0 0 1.9 1.9c1.7.5 8.1.5 8.1.5s6.4 0 8.1-.5a2.7 2.7 0 0 0 1.9-1.9 28 28 0 0 0 .5-3.8 28 28 0 0 0-.5-3.8z" />
        <path d="M10 15V9l5 3-5 3z" fill="#0f172a" />
      </>
    ),
  },
  {
    label: 'WhatsApp',
    href: 'https://wa.me/8801XXXXXXXXX',
    hover: 'hover:bg-[#25D366]',
    icon: (
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.6-1.2.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.1.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z" />
    ),
  },
  {
    label: 'Email',
    href: 'mailto:support@wasirexpress.com',
    hover: 'hover:bg-slate-600',
    icon: (
      <>
        <rect x="2" y="4" width="20" height="16" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M2 6l10 7 10-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </>
    ),
  },
];

function SocialLinks() {
  return (
    <div className="mt-6">
      <p className="text-xs font-bold uppercase tracking-wider text-white">Follow us</p>
      <ul className="mt-3 flex flex-wrap gap-2.5">
        {socials.map((s) => (
          <li key={s.label}>
            <a
              href={s.href}
              target={s.href.startsWith('mailto:') ? undefined : '_blank'}
              rel="noopener noreferrer"
              aria-label={s.label}
              title={s.label}
              className={`flex size-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:-translate-y-0.5 hover:text-white ${s.hover}`}
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="size-5" aria-hidden="true">
                {s.icon}
              </svg>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FooterColumn({ title, children }) {
  return (
    <div>
      <h4 className="text-sm font-bold uppercase tracking-wider text-white">{title}</h4>
      <ul className="mt-4 space-y-2.5 text-sm">{children}</ul>
    </div>
  );
}

export default function Footer() {
  const { categories = [] } = useStore();
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 bg-slate-900 text-slate-400">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 md:grid-cols-4">
        <div>
          <img
            src={logo}
            alt="Wasir Express"
            className="h-10 w-auto rounded-xl bg-white p-1.5 object-contain"
          />
          <p className="mt-4 text-sm leading-relaxed">
            Your trusted store for phones, cameras, headphones, and smart tech.
          </p>
          <SocialLinks />
        </div>

        <FooterColumn title="Shop">
          {categories.map((c) => {
            const catId = getId(c);
            return (
              <li key={catId}>
                <Link to={`/category/${catId}`} className={linkClass}>
                  {c.name}
                </Link>
              </li>
            );
          })}
        </FooterColumn>

        <FooterColumn title="Customer Care">
          <li>
            <Link to="/track" className={linkClass}>
              Track your order
            </Link>
          </li>
          <li>
            <Link to="/returns" className={linkClass}>
              Returns and refunds
            </Link>
          </li>
          <li>
            <Link to="/shipping" className={linkClass}>
              Shipping information
            </Link>
          </li>
          <li>
            <Link to="/faq" className={linkClass}>
              FAQ
            </Link>
          </li>
        </FooterColumn>

        <FooterColumn title="Contact">
          <li>Dhaka, Bangladesh</li>
          <li>+880 1XXX-XXXXXX</li>
          <li>support@wasirexpress.com</li>
        </FooterColumn>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:justify-between sm:px-6">
          <p>© {year} Wasir Express. All rights reserved.</p>
          <p>Secure checkout · Fast delivery</p>
        </div>
      </div>
    </footer>
  );
}