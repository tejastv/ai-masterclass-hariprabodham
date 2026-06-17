import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import './Navbar.css';
import { useAuth } from '../contexts/AuthContext';

interface NavbarProps {
  onLogout?: () => void;
}

const Navbar: React.FC<NavbarProps> = ({ onLogout }) => {
  const { user, role, logout } = useAuth();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    if (onLogout) onLogout();
  };

  const isOnAdmin = location.pathname === '/admin';

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        {/* Brand → always goes to dashboard */}
        <Link to="/dashboard" className="navbar-brand">
          <div className="brand-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div className="brand-text">
            <span className="brand-name">HariPrabodham</span>
            <span className="brand-sub">AI Training Program</span>
          </div>
        </Link>

        {user && (
          <div className="navbar-right">
            {/* Admin toggle link — only visible to admins */}
            {role === 'admin' && (
              <Link
                to={isOnAdmin ? '/dashboard' : '/admin'}
                className="admin-nav-link"
              >
                {isOnAdmin ? (
                  <>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                      <rect x="3" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="2"/>
                      <rect x="14" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="2"/>
                      <rect x="3" y="14" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="2"/>
                      <rect x="14" y="14" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="2"/>
                    </svg>
                    Dashboard
                  </>
                ) : (
                  <>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" fill="currentColor"/>
                    </svg>
                    Admin Panel
                  </>
                )}
              </Link>
            )}

            <div className="user-info">
              {user.photoURL && (
                <img src={user.photoURL} alt={user.displayName || ''} className="user-avatar" />
              )}
              <span className="user-name">{user.displayName?.split(' ')[0]}</span>
            </div>
            <button className="btn-secondary logout-btn" onClick={handleLogout}>
              Sign Out
            </button>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
