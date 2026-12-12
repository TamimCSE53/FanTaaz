// src/admin/AdminLayout.jsx
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ADMIN_LOGIN_PATH, adminRoute } from '../utils/adminPath';
import Footer from '../components/Footer';

const links = [
  { to: adminRoute('products'), label: 'Products', end: true },
  { to: adminRoute('products/new'), label: 'Add product', end: true },
  { to: adminRoute('categories'), label: 'Categories', end: true },
  { to: adminRoute('hero'), label: 'Hero carousel', end: true },
  { to: adminRoute('sales'), label: 'Mega sales', end: true },
  { to: adminRoute('orders'), label: 'Orders', end: true },
  { to: adminRoute('users'), label: 'Users', end: true },
  { to: adminRoute('profile'), label: 'Profile', end: true },
];

export default function AdminLayout() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate(ADMIN_LOGIN_PATH, { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-100">
      <div className="flex flex-1 flex-col lg:flex-row">
        <aside className="bg-slate-900 text-slate-300 lg:w-64 lg:shrink-0">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-4 sm:px-5 sm:py-5">
            <span className="text-lg font-bold tracking-tight text-white">Admin Panel</span>
            <div className="flex items-center gap-2">
              <Link
                to="/"
                className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold text-blue-200 transition hover:bg-white/20 hover:text-white"
              >
                View site
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="cursor-pointer rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/30 hover:text-white"
              >
                Log out
              </button>
            </div>
          </div>

          <nav
            aria-label="Admin navigation"
            className="flex gap-1.5 overflow-x-auto px-3 py-3 lg:flex-col lg:overflow-visible lg:py-4"
          >
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-blue-700 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 p-4 sm:p-8">
          <Outlet />
        </main>
      </div>

      <Footer />
    </div>
  );
}
