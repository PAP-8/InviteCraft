import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  GoogleAuthProvider,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import type { UserAccount } from '../types/admin';
import { isDefaultAdminEmail } from './adminConfig';
import { syncUserProfile } from './adminService';
import { auth, isFirebaseConfigured } from './firebase';

interface AuthContextValue {
  user: User | null;
  userProfile: UserAccount | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isBlocked: boolean;
  loading: boolean;
  isConfigured: boolean;
  loginWithGoogle: () => Promise<User | null>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserAccount | null>(null);
  const [loading, setLoading] = useState(isFirebaseConfigured);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    getRedirectResult(auth).catch(() => {
      // Errors surface through the explicit sign-in action when triggered.
    });

    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const profile = await syncUserProfile(nextUser);
        setUserProfile(profile);
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const refreshProfile = async () => {
    if (!user) return;
    const profile = await syncUserProfile(user);
    setUserProfile(profile);
  };

  /**
   * Google-only sign-in using popup flow on desktop with automatic fallback to
   * redirect flow when mobile browsers or popup blockers disallow popups.
   */
  const loginWithGoogle = async (): Promise<User | null> => {
    if (!auth) {
      throw new Error('Firebase Authentication is not configured. Check your .env file.');
    }
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user) {
        const profile = await syncUserProfile(cred.user);
        setUserProfile(profile);
      }
      return cred.user;
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      if (code === 'auth/popup-blocked') {
        await signInWithRedirect(auth, googleProvider);
        return null;
      }
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        throw new Error('Google sign-in was cancelled. Please try again.');
      }
      if (code === 'auth/unauthorized-domain') {
        throw new Error(
          'This domain is not authorized in Firebase Console → Authentication → Settings → Authorized domains.'
        );
      }
      if (code === 'auth/operation-not-allowed') {
        throw new Error(
          'Enable the Google sign-in provider in Firebase Console → Authentication → Sign-in method.'
        );
      }
      throw error instanceof Error ? error : new Error('Google sign-in failed.');
    }
  };

  const logout = async () => {
    if (!auth) return;
    await signOut(auth);
    setUserProfile(null);
  };

  const isSuperAdmin =
    Boolean(user && isDefaultAdminEmail(user.email)) ||
    userProfile?.role === 'super-admin';
  const isAdmin = isSuperAdmin || userProfile?.role === 'admin';
  const isBlocked = !isSuperAdmin && userProfile?.status === 'blocked';

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        isAdmin,
        isSuperAdmin,
        isBlocked,
        loading,
        isConfigured: isFirebaseConfigured,
        loginWithGoogle,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
