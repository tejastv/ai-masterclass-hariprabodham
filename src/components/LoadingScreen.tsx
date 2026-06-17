import React from 'react';
import './LoadingScreen.css';

const LoadingScreen: React.FC = () => {
  return (
    <div className="loading-screen">
      <div className="bg-orb bg-orb-1" />
      <div className="bg-orb bg-orb-2" />
      <div className="loading-content">
        <div className="loading-logo">
          <img src="/logo.png" alt="HariPrabodham Loading" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
        </div>
        <div className="spinner" />
        <p className="loading-text">Loading your session...</p>
      </div>
    </div>
  );
};

export default LoadingScreen;
