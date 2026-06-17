import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';

/**
 * Watches Firestore activeSessions/{email} in real-time.
 * If another device signs in and overwrites the sessionId,
 * this device detects the mismatch and sets kicked = true,
 * then calls logout() to clear the current auth session.
 */
export const useSessionGuard = () => {
  const { user, sessionId, logout } = useAuth();
  const [kicked, setKicked] = useState(false);

  useEffect(() => {
    // Only guard registered/admin users who have an active session
    if (!user || !sessionId) return;

    const email = user.email?.toLowerCase() || '';

    const unsub = onSnapshot(
      doc(db, 'activeSessions', email),
      (snap) => {
        if (!snap.exists()) return;

        const remoteSessionId: string = snap.data().sessionId;

        // Read from localStorage (synchronous, always up to date)
        const localSessionId = localStorage.getItem(`hp_session_${email}`);

        console.log('[SessionGuard] Remote:', remoteSessionId, '| Local:', localSessionId);

        if (remoteSessionId && localSessionId && remoteSessionId !== localSessionId) {
          console.warn('[SessionGuard] ⚠️ Session mismatch — another device signed in. Kicking this device.');
          setKicked(true);
          logout();
        }
      },
      (err) => {
        console.error('[SessionGuard] Firestore listen error (check rules for activeSessions):', err);
      }
    );

    return unsub;
  }, [user, sessionId]);

  return { kicked };
};
