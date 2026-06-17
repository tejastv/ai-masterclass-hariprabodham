import React from 'react';
import './VideoPlayer.css';

interface VideoPlayerProps {
  isLive: boolean;
  streamUrl?: string;
}

const VideoPlayer: React.FC<VideoPlayerProps> = ({ isLive, streamUrl }) => {
  // Extract YouTube video/live ID from URL
  const getEmbedUrl = (url: string): string => {
    // Handles youtu.be/ID, youtube.com/watch?v=ID, youtube.com/live/ID
    const patterns = [
      /youtu\.be\/([^?&]+)/,
      /youtube\.com\/watch\?v=([^&]+)/,
      /youtube\.com\/live\/([^?&]+)/,
      /youtube\.com\/embed\/([^?&]+)/,
    ];
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return `https://www.youtube.com/embed/${match[1]}?autoplay=1&mute=0&rel=0&modestbranding=1`;
    }
    return url; // fallback: use as-is
  };

  if (!isLive) {
    return (
      <div className="player-placeholder">
        <div className="placeholder-content">
          <div className="placeholder-icon">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" opacity="0.4"/>
              <path d="M9.5 8.5L16 12L9.5 15.5V8.5Z" fill="currentColor" opacity="0.6"/>
            </svg>
          </div>
          <h3 className="placeholder-title">Live Stream Starts Soon</h3>
          <p className="placeholder-desc">
            The session will begin at its scheduled time.<br />
            This player will automatically show the live stream when the session starts.
          </p>
          <div className="placeholder-badge">
            <span className="badge-dot" />
            Waiting for broadcast
          </div>
        </div>

        {/* Decorative animated rings */}
        <div className="ring ring-1" />
        <div className="ring ring-2" />
        <div className="ring ring-3" />
      </div>
    );
  }

  const embedUrl = streamUrl ? getEmbedUrl(streamUrl) : '';

  if (!embedUrl) {
    return (
      <div className="player-placeholder player-placeholder--live">
        <div className="placeholder-content">
          <div className="live-badge-large">
            <span className="live-dot-large" />
            LIVE
          </div>
          <h3 className="placeholder-title">Stream URL Not Set</h3>
          <p className="placeholder-desc">Admin needs to set the stream URL in the admin panel.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="player-container">
      <div className="live-indicator">
        <span className="live-dot-large" />
        LIVE NOW
      </div>
      <div className="video-wrapper">
        <iframe
          src={embedUrl}
          title="Hariprabodham AI Training - Live Session"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="video-iframe"
        />
      </div>
    </div>
  );
};

export default VideoPlayer;
