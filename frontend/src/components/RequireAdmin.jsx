// src/components/RequireAdmin.jsx
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ADMIN_LOGIN_PATH } from '../utils/adminPath';

export default function RequireAdmin({ children }) {
  const { isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 text-sm font-medium text-slate-600">
        Verifying admin session...
      </div>
    );
  }

  if (!isAdmin) {
    const redirectTo = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to={ADMIN_LOGIN_PATH} replace state={{ from: redirectTo }} />;
  }

  return children;
}