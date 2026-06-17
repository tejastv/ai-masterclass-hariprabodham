import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  type User,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { doc, getDoc, setDoc, deleteDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';

export type UserRole = 'admin' | 'registered' | 'unregistered' | null;

interface AuthContextType {
  user: User | null;
  role: UserRole;
  loading: boolean;
  sessionId: string | null;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Session ID localStorage key per user
const sessionKey = (email: string) => `hp_session_${email}`;

// Generate a unique session ID
const generateSessionId = (): string =>
  Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 10);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser]       = useState<User | null>(null);
  const [role, setRole]       = useState<UserRole>(null);
  const [loading, setLoading] = useState(true);
  const [sessionId, setSessionId] = useState<string | null>(null);

  // ── Role determination ──────────────────────────────────────

  const determineRole = async (firebaseUser: User): Promise<UserRole> => {
    const email = firebaseUser.email?.toLowerCase() || '';
    console.log('[Auth] Determining role for:', email);

    try {
      const adminDoc = await getDoc(doc(db, 'admins', email));
      console.log('[Auth] admins doc exists:', adminDoc.exists());
      if (adminDoc.exists()) { console.log('[Auth] Role → admin'); return 'admin'; }
    } catch (err) {
      console.error('[Auth] ❌ Failed to read admins collection. Check Firestore Rules:', err);
    }

    try {
      const userDoc = await getDoc(doc(db, 'registeredUsers', email));
      console.log('[Auth] registeredUsers doc exists:', userDoc.exists());
      if (userDoc.exists()) { console.log('[Auth] Role → registered'); return 'registered'; }
    } catch (err) {
      console.error('[Auth] ❌ Failed to read registeredUsers collection. Check Firestore Rules:', err);
    }

    console.log('[Auth] Role → unregistered');
    return 'unregistered';
  };

  // ── Session management ───────────────────────────────────────
  // Uses localStorage so the same device/browser reuses the same sessionId
  // across page refreshes. A NEW device generates a NEW sessionId,
  // overwrites Firestore, and kicks the old device via onSnapshot.

  const createSession = async (firebaseUser: User) => {
    const email = firebaseUser.email?.toLowerCase() || '';
    const key   = sessionKey(email);

    // Reuse existing sessionId for this browser/device
    let sid = localStorage.getItem(key);
    if (!sid) {
      sid = generateSessionId();
      localStorage.setItem(key, sid);
    }

    try {
      await setDoc(doc(db, 'activeSessions', email), {
        sessionId: sid,
        email,
        deviceInfo: navigator.userAgent.substring(0, 120),
        startedAt: new Date().toISOString(),
      });
      console.log('[Session] Created session:', sid);
    } catch (err) {
      console.error('[Session] Failed to write session (check Firestore rules):', err);
    }

    setSessionId(sid);
    return sid;
  };

  const clearSession = async (email: string) => {
    localStorage.removeItem(sessionKey(email));
    try {
      await deleteDoc(doc(db, 'activeSessions', email));
    } catch (_) { /* ignore */ }
    setSessionId(null);
  };

  // ── Auth state listener ──────────────────────────────────────

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        const r = await determineRole(firebaseUser);
        setRole(r);
        // Only create sessions for registered users and admins
        if (r === 'registered' || r === 'admin') {
          await createSession(firebaseUser);
        }
      } else {
        setRole(null);
        setSessionId(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  // ── Public methods ───────────────────────────────────────────

  const signInWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('Google sign-in error:', error);
      throw error;
    }
  };

  const logout = async () => {
    const email = user?.email?.toLowerCase() || '';
    if (email) await clearSession(email);
    await signOut(auth);
    setRole(null);
  };

  return (
    <AuthContext.Provider value={{ user, role, loading, sessionId, signInWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
