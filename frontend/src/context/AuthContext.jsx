// src/context/AuthContext.jsx
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as authApi from '../api/auth';
import { tokenStore } from '../api/client';
import { ADMIN_BASE, isAdminPath } from '../utils/adminPath';

const PENDING_KEY = 'we_pending_otp';

export const RESEND_COOLDOWN_MS = 30 * 1000;

const readPending = () => {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const writePending = (value) => {
  try {
    if (value) sessionStorage.setItem(PENDING_KEY, JSON.stringify(value));
    else sessionStorage.removeItem(PENDING_KEY);
  } catch {
    // Ignore storage errors
  }
};

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [pending, setPending] = useState(readPending);
  const [loading, setLoading] = useState(true);

  const savePending = useCallback((nextPending) => {
    writePending(nextPending);
    setPending(nextPending);
  }, []);

  useEffect(() => {
    let active = true;

    const hydrate = async () => {
      try {
        if (tokenStore.getAdmin() || isAdminPath(window.location.pathname)) {
          try {
            const data = await authApi.adminMe();
            if (active && data?.user) {
              setUser(data.user);
              return;
            }
          } catch {
            tokenStore.setAdmin('');
          }
        }

        if (tokenStore.getCustomer()) {
          try {
            const data = await authApi.getMe();
            if (active && data?.user) {
              setUser(data.user);
              return;
            }
          } catch {
            tokenStore.setCustomer('');
          }
        }

        // Fall back to httpOnly refresh cookie if present (customer routes only)
        if (!isAdminPath(window.location.pathname)) {
          try {
            const data = await authApi.refreshSession();
            if (active && data?.user) {
              tokenStore.setCustomer(data.accessToken);
              setUser(data.user);
            }
          } catch {
            // Not signed in
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    hydrate();
    return () => {
      active = false;
    };
  }, []);

  const startSignup = useCallback(
    async ({ name, email, password }) => {
      const data = await authApi.signup({ name, email, password });
      savePending({
        purpose: 'signup',
        email: data.email,
        next: '/',
        expiresAt: data.expiresAt,
        lastSentAt: data.lastSentAt,
      });
    },
    [savePending]
  );

  const login = useCallback(async ({ email, password }) => {
    const data = await authApi.login({ email, password });
    tokenStore.setCustomer(data.accessToken);
    setUser(data.user);
    return data.user;
  }, []);

  const startAdminLogin = useCallback(
    async ({ email, password, next = ADMIN_BASE }) => {
      const data = await authApi.adminLogin({ email, password });
      savePending({
        purpose: 'admin-login',
        email: data.email,
        next,
        expiresAt: data.expiresAt,
        lastSentAt: data.lastSentAt,
      });
    },
    [savePending]
  );

  const verifyCode = useCallback(
    async (code) => {
      const current = readPending();
      if (!current) {
        throw new Error('Your verification session has ended. Please start again.');
      }

      if (current.purpose === 'admin-login') {
        const data = await authApi.adminVerify({ email: current.email, code });
        tokenStore.setAdmin(data.accessToken);
        savePending(null);
        setUser(data.user);
        return { user: data.user, next: current.next || ADMIN_BASE };
      }

      const data = await authApi.verifySignup({
        email: current.email,
        code,
        purpose: 'signup',
      });
      tokenStore.setCustomer(data.accessToken);
      savePending(null);
      setUser(data.user);
      return { user: data.user, next: current.next || '/' };
    },
    [savePending]
  );

  const resendCode = useCallback(async () => {
    const current = readPending();
    if (!current) {
      throw new Error('Your verification session has ended. Please start again.');
    }

    const data =
      current.purpose === 'admin-login'
        ? await authApi.adminResendOtp({ email: current.email })
        : await authApi.resendOtp({ email: current.email, purpose: current.purpose });

    savePending({
      ...current,
      expiresAt: data.expiresAt,
      lastSentAt: data.lastSentAt,
    });
  }, [savePending]);

  const cancelVerification = useCallback(() => {
    savePending(null);
  }, [savePending]);

  const logout = useCallback(async () => {
    const wasAdmin = user?.role === 'admin';
    try {
      if (wasAdmin) await authApi.adminLogout();
      else await authApi.logout();
    } catch {
      // Clear local session even if request fails
    } finally {
      savePending(null);
      tokenStore.clearAll();
      setUser(null);
    }
  }, [user?.role, savePending]);

  const updateProfile = useCallback(
    async (payload) => {
      const updated = await authApi.updateProfile(payload, {
        isAdmin: user?.role === 'admin',
      });
      setUser(updated);
      return updated;
    },
    [user?.role]
  );

  const uploadAvatar = useCallback(
    async (file) => {
      const updated = await authApi.uploadAvatar(file, {
        isAdmin: user?.role === 'admin',
      });
      setUser(updated);
      return updated;
    },
    [user?.role]
  );

  const changePassword = useCallback(
    async (payload) =>
      authApi.changePassword(payload, {
        isAdmin: user?.role === 'admin',
      }),
    [user?.role]
  );

  const value = useMemo(
    () => ({
      user,
      loading,
      isLoggedIn: Boolean(user),
      isAdmin: user?.role === 'admin',
      pending,
      startSignup,
      login,
      startAdminLogin,
      verifyCode,
      resendCode,
      cancelVerification,
      logout,
      updateProfile,
      uploadAvatar,
      changePassword,
    }),
    [
      user,
      loading,
      pending,
      startSignup,
      login,
      startAdminLogin,
      verifyCode,
      resendCode,
      cancelVerification,
      logout,
      updateProfile,
      uploadAvatar,
      changePassword,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
