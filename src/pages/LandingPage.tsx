import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import './LandingPage.css';

const LandingPage: React.FC = () => {
  const { signInWithGoogle } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSignIn = async () => {
    setLoading(true);
    setError('');
    try {
      await signInWithGoogle();
    } catch {
      setError('Sign-in failed. Please try again.');
      setLoading(false);
    }
  };

  const sessions = [
    { num: '01', date: '21st June 2026', day: 'Sunday', time: '10:30 AM – 12:30 PM' },
    { num: '02', date: '27th June 2026', day: 'Saturday', time: '8:00 PM – 10:00 PM' },
    { num: '03', date: '28th June 2026', day: 'Sunday', time: '10:30 AM – 12:30 PM' },
  ];

  return (
    <div className="landing">
      {/* Background orbs */}
      <div className="bg-orb bg-orb-1" />
      <div className="bg-orb bg-orb-2" />

      {/* Hero */}
      <section className="hero">
        <div className="hero-badge fade-in-up">
          <span className="hero-badge-dot" />
          Hariprabodham Mumbai
        </div>

        <div className="hero-logo fade-in-up stagger-1">
          <div className="hero-logo-ring">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        </div>

        <h1 className="hero-title fade-in-up stagger-2">
          <span className="gradient-text">AI Training</span>
          <br />Program
        </h1>

        <p className="hero-subtitle fade-in-up stagger-3">
          Master Class in 3 Sessions · Learn · Grow · Transform<br />
          Be Future-Ready with AI
        </p>

        <div className="hero-tagline fade-in-up stagger-4">
          <span>By HariPrabodham Mumbai</span>
        </div>

        {/* Sign In Card */}
        <div className="signin-card glass-card fade-in-up stagger-5">
          <div className="signin-card-header">
            <div className="signin-lock-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <rect x="3" y="11" width="18" height="11" rx="2" stroke="currentColor" strokeWidth="2"/>
                <path d="M7 11V7a5 5 0 0110 0v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            </div>
            <div>
              <h3 className="signin-title">Participant Portal</h3>
              <p className="signin-desc">Sign in with your registered Google account to access the seminar</p>
            </div>
          </div>

          {error && <div className="signin-error">{error}</div>}

          <button
            className="btn-primary google-btn"
            onClick={handleSignIn}
            disabled={loading}
          >
            {loading ? (
              <div className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }} />
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
            )}
            {loading ? 'Signing in...' : 'Continue with Google'}
          </button>

          <p className="signin-note">
            Only registered participants can access the live sessions.
          </p>
        </div>
      </section>

      {/* Sessions Section */}
      <section className="sessions-section">
        <div className="section-header">
          <div className="section-tag">Schedule</div>
          <h2 className="section-title">Master Class <span className="gradient-text">3 Sessions</span></h2>
          <p className="section-subtitle">Attend all 3 sessions to complete your journey and master AI</p>
        </div>

        <div className="sessions-grid">
          {sessions.map((s, i) => (
            <div key={s.num} className={`session-card glass-card fade-in-up stagger-${i + 1}`}>
              <div className="session-number">SESSION {s.num}</div>
              <div className="session-details">
                <div className="session-date">{s.date}</div>
                <div className="session-day">{s.day}</div>
              </div>
              <div className="session-time">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                  <path d="M12 6v6l4 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
                {s.time}
              </div>
            </div>
          ))}
        </div>

        <div className="sessions-note">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
            <path d="M12 8v4M12 16h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
          Attendance in all 3 sessions is strongly recommended to make the most of this Master Class.
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <p>© 2026 HariPrabodham Mumbai · AI Training Program</p>
        <p className="footer-sub">Learn · Grow · Transform</p>
      </footer>
    </div>
  );
};

export default LandingPage;
