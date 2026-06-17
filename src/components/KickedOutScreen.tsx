import React from 'react';
import './KickedOutScreen.css';

interface KickedOutScreenProps {
  onSignInAgain: () => void;
}

const KickedOutScreen: React.FC<KickedOutScreenProps> = ({ onSignInAgain }) => {
  return (
    <div className="kicked-screen">
      <div className="bg-orb bg-orb-1" />
      <div className="bg-orb bg-orb-2" />

      <div className="kicked-card glass-card fade-in-up">
        {/* Icon */}
        <div className="kicked-icon">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M12 8v4M12 16h.01"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* Heading */}
        <h1 className="kicked-title">Session Ended</h1>
        <p className="kicked-subtitle">
          Your account was signed in on another device.<br />
          Only <strong>one device</strong> can access the seminar at a time.
        </p>

        {/* Info box */}
        <div className="kicked-info">
          <div className="kicked-info-row">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
              <path d="M12 8v4M12 16h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            <span>
              If this wasn't you, someone else may have access to your account.
              Sign in here to reclaim your session and kick the other device.
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="kicked-actions">
          <button className="btn-primary" onClick={onSignInAgain}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path
                d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Sign In Again (This Device)
          </button>
          <p className="kicked-note">
            Signing in here will end the session on the other device.
          </p>
        </div>
      </div>
    </div>
  );
};

export default KickedOutScreen;
