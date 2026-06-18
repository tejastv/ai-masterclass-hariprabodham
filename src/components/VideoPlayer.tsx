import React from 'react';
import './VideoPlayer.css';

interface VideoPlayerProps {
  isLive: boolean;
  streamUrl?: string;
}

const VideoPlayer: React.FC<VideoPlayerProps> = ({ isLive, streamUrl }) => {
  // Extract video ID from URL or handle raw iframe code
  const getEmbedUrl = (url: string): string => {
    // Helper to append parameters safely
    const appendVimeoParams = (vimeoUrl: string) => {
      // dnt=1 prevents Vimeo from relying on third-party tracking cookies, fixing mobile iframe blocks
      return vimeoUrl.includes('?') ? `${vimeoUrl}&dnt=1&app_id=122963` : `${vimeoUrl}?dnt=1&app_id=122963`;
    };

    // If the admin pastes the raw <iframe> code, extract the src URL
    if (url.includes('<iframe') && url.includes('src=')) {
      const srcMatch = url.match(/src="([^"]+)"/);
      if (srcMatch) {
        const src = srcMatch[1];
        return src.includes('vimeo.com') ? appendVimeoParams(src) : src;
      }
    }

    // Handle Vimeo Event URLs
    if (url.includes('vimeo.com/event/')) {
      // Match ID and optional private hash (e.g., 12345/abcdef)
      const vimeoEventMatch = url.match(/vimeo\.com\/event\/(\d+)(?:\/([a-zA-Z0-9]+))?/);
      if (vimeoEventMatch) {
        const eventId = vimeoEventMatch[1];
        const hashPath = vimeoEventMatch[2] ? `/${vimeoEventMatch[2]}` : '';
        // Also preserve any query parameters like ?h=...
        const queryParams = url.includes('?') ? url.substring(url.indexOf('?')) : '';
        // Build the embed URL preserving the hash, omitting /interaction
        const eventUrl = `https://vimeo.com/event/${eventId}${hashPath}/embed${queryParams}`;
        return appendVimeoParams(eventUrl);
      }
    }

    // Handle standard Vimeo Video URLs (preserving private hashes like vimeo.com/12345/abcdef or ?h=abcdef)
    if (url.includes('vimeo.com/') && !url.includes('/event/')) {
      // Check if it's already a player.vimeo.com URL
      if (url.includes('player.vimeo.com/video/')) {
        return appendVimeoParams(url);
      }
      
      // Match ID and optional private hash (e.g., 12345/abcdef)
      const vimeoVideoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([a-zA-Z0-9]+))?/);
      if (vimeoVideoMatch) {
        const videoId = vimeoVideoMatch[1];
        const hashPath = vimeoVideoMatch[2] ? `?h=${vimeoVideoMatch[2]}` : '';
        
        // Also preserve any query parameters like ?h=... if passed that way
        const queryParams = url.includes('?') ? url.substring(url.indexOf('?')) : '';
        // Prioritize URL query params if they exist, otherwise use the path hash
        const finalQuery = queryParams.includes('h=') ? queryParams : (hashPath || '');
        
        const videoUrl = `https://player.vimeo.com/video/${videoId}${finalQuery}`;
        return appendVimeoParams(videoUrl);
      }
    }

    // Handles YouTube URLs (youtu.be/ID, youtube.com/watch?v=ID, etc.)
    const ytPatterns = [
      /youtu\.be\/([^?&]+)/,
      /youtube\.com\/watch\?v=([^&]+)/,
      /youtube\.com\/live\/([^?&]+)/,
      /youtube\.com\/embed\/([^?&]+)/,
    ];
    for (const pattern of ytPatterns) {
      const match = url.match(pattern);
      if (match) return `https://www.youtube.com/embed/${match[1]}?autoplay=1&mute=0&rel=0&modestbranding=1&controls=0&disablekb=1`;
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
          allow="autoplay; fullscreen; picture-in-picture; encrypted-media; web-share; storage-access"
          allowFullScreen
          className="video-iframe"
        />
      </div>
    </div>
  );
};

export default VideoPlayer;
