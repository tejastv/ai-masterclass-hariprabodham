import React, { useEffect, useState } from 'react';
import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { useSessionGuard } from '../hooks/useSessionGuard';
import Navbar from '../components/Navbar';
import CountdownTimer from '../components/CountdownTimer';
import VideoPlayer from '../components/VideoPlayer';
import KickedOutScreen from '../components/KickedOutScreen';
import './DashboardPage.css';

interface SeminarStatus {
  isLive: boolean;
  streamUrl: string;
  currentSession: number;
  message: string;
}

// All sessions in IST (UTC+5:30)
const SESSIONS = [
  {
    num: 1,
    label: 'Session 01',
    date: '21st June 2026, Sunday',
    time: '10:30 AM – 12:30 PM IST',
    // IST = UTC + 5:30 → 10:30 IST = 05:00 UTC
    target: new Date('2026-06-21T05:00:00Z'),
  },
  {
    num: 2,
    label: 'Session 02',
    date: '27th June 2026, Saturday',
    time: '8:00 PM – 10:00 PM IST',
    // 20:00 IST = 14:30 UTC
    target: new Date('2026-06-27T14:30:00Z'),
  },
  {
    num: 3,
    label: 'Session 03',
    date: '28th June 2026, Sunday',
    time: '10:30 AM – 12:30 PM IST',
    target: new Date('2026-06-28T05:00:00Z'),
  },
];

const getNextSession = () => {
  const now = Date.now();
  return SESSIONS.find((s) => s.target.getTime() > now) || SESSIONS[SESSIONS.length - 1];
};

const DashboardPage: React.FC = () => {
  const { user, signInWithGoogle } = useAuth();
  const { kicked } = useSessionGuard();
  const [seminar, setSeminar] = useState<SeminarStatus>({
    isLive: false,
    streamUrl: '',
    currentSession: 1,
    message: '',
  });

  const nextSession = getNextSession();

  useEffect(() => {
    // Real-time listener on seminar status doc
    const unsub = onSnapshot(
      doc(db, 'seminar', 'status'),
      (snap) => {
        console.log('[Dashboard] seminar/status snapshot received, exists:', snap.exists());
        if (snap.exists()) {
          const data = snap.data();
          const loadedSession = data.currentSession ?? 1;
          const activeSessionData = data.sessions ? data.sessions[loadedSession] : null;
          
          setSeminar({
            isLive: data.isLive ?? false,
            currentSession: loadedSession,
            streamUrl: activeSessionData?.streamUrl ?? data.streamUrl ?? '',
            message: activeSessionData?.message ?? data.message ?? '',
          });
        }
      },
      (err) => {
        // This fires if Firestore Rules block the read
        console.error('[Dashboard] ❌ Failed to listen to seminar/status — Check Firestore Rules for seminar collection:', err.message);
      }
    );
    return unsub;
  }, []);

  // Log attendance for the current session
  useEffect(() => {
    if (user?.email && seminar.currentSession) {
      const logAttendance = async () => {
        try {
          await setDoc(
            doc(db, 'attendance', `session_${seminar.currentSession}`, 'attendees', user.email!.toLowerCase()),
            {
              name: user.displayName || 'Unknown',
              email: user.email!.toLowerCase(),
              timestamp: serverTimestamp(),
            },
            { merge: true }
          );
          console.log(`[Dashboard] Attendance logged for session ${seminar.currentSession}`);
        } catch (err) {
          console.error('[Dashboard] Failed to log attendance (check Firestore rules):', err);
        }
      };
      logAttendance();
    }
  }, [user, seminar.currentSession]);

  // If kicked by another device sign-in, show the kicked screen
  if (kicked) {
    return <KickedOutScreen onSignInAgain={signInWithGoogle} />;
  }

  return (
    <div className="dashboard">
      <div className="bg-orb bg-orb-1" />
      <div className="bg-orb bg-orb-2" />

      <Navbar />

      <main className="dashboard-main">
        {/* Welcome */}
        <div className="welcome-row fade-in-up">
          <div className="welcome-text">
            <h1 className="welcome-title">
              Welcome back, <span className="gradient-text">{user?.displayName?.split(' ')[0]}</span> 👋
            </h1>
            <p className="welcome-sub">
              Your seat is confirmed for the AI Training Program. Get ready to learn!
            </p>
          </div>
          <div className="welcome-badge">
            <div className="badge-dot-green" />
            Participant
          </div>
        </div>

        {/* Announcement Banner (Visible anytime a message exists) */}
        {seminar.message && (
          <div className="announcement-banner fade-in-up">
            <div className="announcement-icon-wrapper">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
              </svg>
            </div>
            <span className="announcement-text">{seminar.message}</span>
          </div>
        )}

        {/* Live Banner */}
        {seminar.isLive && (
          <div className="live-banner fade-in-up">
            <div className="live-banner-left">
              <span className="live-pill">
                <span className="live-dot-large" />
                LIVE NOW
              </span>
              <span className="live-banner-text">
                Session {seminar.currentSession} is live — Join now!
              </span>
            </div>
          </div>
        )}

        {/* Video Player */}
        <div className="player-section fade-in-up stagger-1">
          <div className="player-section-header">
            <h2 className="player-section-title">
              {seminar.isLive
                ? `Session ${seminar.currentSession} — Live Stream`
                : 'Live Session Player'}
            </h2>
            {!seminar.isLive && (
              <span className="player-status-badge">
                <span style={{ width: 7, height: 7, background: 'var(--text-muted)', borderRadius: '50%', display: 'inline-block' }} />
                Offline
              </span>
            )}
          </div>
          <VideoPlayer isLive={seminar.isLive} streamUrl={seminar.streamUrl} />
        </div>

        {/* Countdown */}
        {!seminar.isLive && (
          <div className="countdown-section glass-card fade-in-up stagger-2">
            <div className="countdown-section-label">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2"/>
                <path d="M16 2v4M8 2v4M3 10h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
              <span>Next Up</span>
            </div>
            <CountdownTimer
              targetDate={nextSession.target}
              sessionLabel={nextSession.label}
            />
            <div className="countdown-session-info">
              <span>{nextSession.date}</span>
              <span className="dot-sep">·</span>
              <span>{nextSession.time}</span>
            </div>
          </div>
        )}


      </main>
    </div>
  );
};

export default DashboardPage;
