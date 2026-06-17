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

  const [isDropdownOpen, setIsDropdownOpen] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isOnAdmin = location.pathname === '/admin';

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        {/* Brand → always goes to dashboard */}
        <Link to="/dashboard" className="navbar-brand">
          <div className="brand-icon" style={{ background: 'transparent', padding: 0 }}>
            <img src="/logo.png" alt="HariPrabodham" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
          </div>
          <div className="brand-text">
            <span className="brand-name">HariPrabodham</span>
            <span className="brand-sub">AI Training Program</span>
          </div>
        </Link>

        {user && (
          <div className="navbar-right">
            <div className="user-profile-menu" ref={dropdownRef}>
              <div className="user-info" onClick={() => setIsDropdownOpen(!isDropdownOpen)}>
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName || ''} className="user-avatar" />
                ) : (
                  <div className="user-avatar-fallback">
                    {user.displayName?.charAt(0) || 'U'}
                  </div>
                )}
                <span className="user-name">{user.displayName?.split(' ')[0]}</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={`dropdown-arrow ${isDropdownOpen ? 'open' : ''}`}>
                  <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>

              {isDropdownOpen && (
                <div className="dropdown-menu fade-in-up">
                  <div className="dropdown-header">
                    <p className="dropdown-name">{user.displayName}</p>
                    <p className="dropdown-email">{user.email}</p>
                  </div>
                  
                  <div className="dropdown-divider"></div>

                  {role === 'admin' && (
                    <Link
                      to={isOnAdmin ? '/dashboard' : '/admin'}
                      className="dropdown-item"
                      onClick={() => setIsDropdownOpen(false)}
                    >
                      {isOnAdmin ? (
                        <>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                            <rect x="3" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="2"/>
                            <rect x="14" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="2"/>
                            <rect x="3" y="14" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="2"/>
                            <rect x="14" y="14" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="2"/>
                          </svg>
                          Return to Dashboard
                        </>
                      ) : (
                        <>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" fill="currentColor"/>
                          </svg>
                          Admin Panel
                        </>
                      )}
                    </Link>
                  )}

                  <button className="dropdown-item text-danger" onClick={handleLogout}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
