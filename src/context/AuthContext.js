import { createContext, useContext, useEffect, useState } from 'react';

import { buildUserRecord, saveBankData } from '../services/mockApi';
import { STORAGE_KEYS, readStorage, removeStorage, writeStorage } from '../services/storage';
import { supabaseEnabled } from '../services/supabase';
import {
  getCurrentSession,
  onAuthStateChange,
  signInWithPassword,
  signOut as supabaseSignOut,
  signUpWithPassword,
} from '../services/supabaseApi';
import { normalizePhone, sortByNewest } from '../utils/formatters';
import { useBank } from './UserContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { bankState, isReady, refresh } = useBank();
  const [session, setSession] = useState(null);
  const [isHydrating, setIsHydrating] = useState(true);

  // ---------------------------------------------------------------
  // Hydrate session (mock + supabase share storage key so logout works
  // identically on either backend).
  // ---------------------------------------------------------------
  useEffect(() => {
    if (!isReady) {
      return undefined;
    }

    let active = true;

    (async () => {
      try {
        if (supabaseEnabled) {
          try {
            const supaSession = await getCurrentSession();
            if (active && supaSession?.user) {
              setSession({
                userId: supaSession.user.id,
                email: supaSession.user.email,
                loggedInAt: new Date().toISOString(),
                rememberMe: true,
                source: 'supabase',
              });
              setIsHydrating(false);
              return;
            }
          } catch (error) {
            console.warn('[AuthContext] Supabase session check failed:', error?.message);
          }
        }

        const storedSession = await readStorage(STORAGE_KEYS.authSession, null);

        if (!active) return;

        // For mock mode, only restore the session if the user still exists.
        if (storedSession && storedSession.source !== 'supabase') {
          const stillExists = bankState?.users.some((user) => user.id === storedSession.userId);
          if (stillExists) {
            setSession(storedSession);
          } else {
            await removeStorage(STORAGE_KEYS.authSession);
          }
        }

        setIsHydrating(false);
      } catch (error) {
        console.error('[AuthContext] Hydration error:', error);
        setIsHydrating(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [isReady, bankState?.users]);

  // Subscribe to Supabase auth state so external sign-outs / token expiry
  // surface immediately.
  useEffect(() => {
    if (!supabaseEnabled) return undefined;
    const { data } = onAuthStateChange((nextSupaSession) => {
      if (nextSupaSession?.user) {
        setSession({
          userId: nextSupaSession.user.id,
          email: nextSupaSession.user.email,
          loggedInAt: new Date().toISOString(),
          rememberMe: true,
          source: 'supabase',
        });
        refresh().catch(() => {});
      } else {
        setSession(null);
      }
    });
    return () => data?.subscription?.unsubscribe?.();
  }, [refresh]);

  // Drop mock sessions if the user vanished from local state.
  useEffect(() => {
    if (!session || session.source === 'supabase' || !bankState) return;
    const userStillExists = bankState.users.some((item) => item.id === session.userId);
    if (!userStillExists) {
      setSession(null);
      removeStorage(STORAGE_KEYS.authSession).catch(() => {});
    }
  }, [bankState, session]);

  const user = session ? bankState?.users.find((item) => item.id === session.userId) || null : null;
  const status = !isReady || isHydrating ? 'loading' : user ? 'authenticated' : 'unauthenticated';

  // ---------------------------------------------------------------
  // login / signup / logout
  // ---------------------------------------------------------------

  async function login({ email, password, rememberMe = true }) {
    const normalizedEmail = email.trim().toLowerCase();

    if (supabaseEnabled) {
      const result = await signInWithPassword({ email: normalizedEmail, password });
      if (!result?.user) {
        throw new Error('Sign-in failed. Please try again.');
      }

      // After Supabase sign-in, refresh local cache so user appears in bankState.
      await refresh().catch(() => {});

      const nextSession = {
        userId: result.user.id,
        email: result.user.email,
        loggedInAt: new Date().toISOString(),
        rememberMe,
        source: 'supabase',
      };
      setSession(nextSession);
      return result.user;
    }

    // Mock fallback (offline demo).
    const matchedUser = bankState?.users.find((candidate) => {
      return candidate.email === normalizedEmail && candidate.password === password.trim();
    });

    if (!matchedUser) {
      throw new Error('Invalid credentials. Double-check the email and password.');
    }

    const nextSession = {
      loggedInAt: new Date().toISOString(),
      rememberMe,
      role: matchedUser.role,
      userId: matchedUser.id,
      source: 'mock',
    };

    setSession(nextSession);

    if (rememberMe) {
      await writeStorage(STORAGE_KEYS.authSession, nextSession);
    } else {
      await removeStorage(STORAGE_KEYS.authSession);
    }

    return matchedUser;
  }

  async function signUp({ name, email, password, phone }) {
    if (supabaseEnabled) {
      const result = await signUpWithPassword({
        fullName: name,
        email,
        password,
        phone,
      });

      if (result?.session) {
        await refresh().catch(() => {});
        const nextSession = {
          userId: result.user.id,
          email: result.user.email,
          loggedInAt: new Date().toISOString(),
          rememberMe: true,
          source: 'supabase',
        };
        setSession(nextSession);
        return { user: result.user, requiresEmailConfirmation: false };
      }

      // Email confirmation enabled — user has to verify before they can sign in.
      return { user: result?.user, requiresEmailConfirmation: true };
    }

    // Mock fallback: create the user inside bankState and log them in.
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = normalizePhone(phone);
    const duplicate = bankState.users.find((user) => user.email === normalizedEmail || user.phone === normalizedPhone);

    if (duplicate) {
      throw new Error('An account with that email or phone already exists.');
    }

    const newUser = buildUserRecord({
      name,
      email: normalizedEmail,
      phone: normalizedPhone,
      currency: 'USD',
      initialBalance: 0,
      relationshipManager: 'Advisory Desk',
      status: 'active',
    });

    // Override password with what the client chose.
    newUser.password = password;

    const nextState = {
      ...bankState,
      users: sortByNewest([...bankState.users, newUser]),
    };

    await saveBankData(nextState);
    await refresh();

    const nextSession = {
      loggedInAt: new Date().toISOString(),
      rememberMe: true,
      role: 'user',
      userId: newUser.id,
      source: 'mock',
    };
    setSession(nextSession);
    await writeStorage(STORAGE_KEYS.authSession, nextSession);
    return { user: newUser, requiresEmailConfirmation: false };
  }

  async function logout() {
    if (supabaseEnabled && session?.source === 'supabase') {
      await supabaseSignOut();
    }
    setSession(null);
    await removeStorage(STORAGE_KEYS.authSession);
  }

  return (
    <AuthContext.Provider
      value={{
        login,
        logout,
        session,
        signUp,
        status,
        user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider.');
  }

  return context;
}
