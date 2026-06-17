import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import Navbar from '../components/Navbar';
import './NotRegisteredPage.css';

const NotRegisteredPage: React.FC = () => {
  const { user, logout } = useAuth();

  return (
    <div className="not-registered">
      <div className="bg-orb bg-orb-1" />
      <div className="bg-orb bg-orb-2" />
      <Navbar />

      <main className="not-registered-main">
        <div className="not-registered-card glass-card fade-in-up">
          <div className="nr-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5"/>
              <path d="M12 8v5M12 16h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>

          <h1 className="nr-title">Registration Not Found</h1>

          <p className="nr-desc">
            Hi <strong>{user?.displayName?.split(' ')[0]}</strong>, your Google account
            ({user?.email}) is not registered for the AI Training Program.
          </p>

          <div className="nr-steps">
            <div className="nr-step">
              <div className="nr-step-num">1</div>
              <div className="nr-step-text">
                <strong>Already registered?</strong> Make sure you're signed in with the same Gmail 
                you used in the registration form.
              </div>
            </div>
            <div className="nr-step">
              <div className="nr-step-num">2</div>
              <div className="nr-step-text">
                <strong>Not yet registered?</strong> Complete the payment of ₹936/- and fill the 
                confirmation form. Your access will be activated within 24 hours.
              </div>
            </div>
            <div className="nr-step">
              <div className="nr-step-num">3</div>
              <div className="nr-step-text">
                <strong>Need help?</strong> Contact the HariPrabodham team for assistance.
              </div>
            </div>
          </div>

          <div className="nr-actions">
            <a
              href="https://forms.gle/D5AQRY3AkjdjSQ7YA"
              target="_blank"
              rel="noreferrer"
              className="btn-primary"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                <polyline points="15 3 21 3 21 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                <line x1="10" y1="14" x2="21" y2="3" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
              Open Payment Form
            </a>
            <button className="btn-secondary" onClick={logout}>
              Sign in with different account
            </button>
          </div>

          <div className="nr-deadline">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
              <path d="M12 6v6l4 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            Last date for payment: <strong>18th June 2026</strong>
          </div>
        </div>
      </main>
    </div>
  );
};

export default NotRegisteredPage;
