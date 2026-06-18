import React, { useEffect, useRef, useState } from 'react';
import { doc, getDoc, setDoc, writeBatch, collection, getCountFromServer, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { useSessionGuard } from '../hooks/useSessionGuard';
import Navbar from '../components/Navbar';
import KickedOutScreen from '../components/KickedOutScreen';
import './AdminPage.css';

interface CsvRow {
  name: string;
  email: string;
  phone?: string;
  mandal?: string;
  valid: boolean;
  error?: string;
}

interface ImportResult {
  success: number;
  failed: number;
  errors: string[];
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const AdminPage: React.FC = () => {
  const { user, signInWithGoogle } = useAuth();
  const { kicked } = useSessionGuard();

  // Broadcast state
  const [isLive, setIsLive] = useState(false);
  const [dbLiveSession, setDbLiveSession] = useState(1);
  const [currentSession, setCurrentSession] = useState(1);
  const [sessions, setSessions] = useState<{ [key: number]: { streamUrl: string; message: string } }>({
    1: { streamUrl: '', message: '' },
    2: { streamUrl: '', message: '' },
    3: { streamUrl: '', message: '' },
  });
  const [savingStream, setSavingStream] = useState(false);
  const [savedStream, setSavedStream] = useState(false);
  const [savingMessage, setSavingMessage] = useState(false);
  const [savedMessage, setSavedMessage] = useState(false);
  const [statusLoading, setStatusLoading] = useState(true);
  const [toggleSaving, setToggleSaving] = useState(false);

  // Participant stats
  const [participantCount, setParticipantCount] = useState<number | null>(null);

  // Load current seminar status from Firestore once on mount
  useEffect(() => {
    const loadStatus = async () => {
      try {
        const snap = await getDoc(doc(db, 'seminar', 'status'));
        if (snap.exists()) {
          const data = snap.data();
          setIsLive(data.isLive ?? false);
          const loadedSession = data.currentSession ?? 1;
          setDbLiveSession(loadedSession);
          setCurrentSession(loadedSession);
          
          if (data.sessions) {
            setSessions(data.sessions);
          } else {
            // Backward compatibility migration
            setSessions(prev => ({
              ...prev,
              [loadedSession]: {
                streamUrl: data.streamUrl ?? '',
                message: data.message ?? ''
              }
            }));
          }
        }
      } catch (err) {
        console.error('[Admin] Failed to load seminar status:', err);
      } finally {
        setStatusLoading(false);
      }
    };

    const loadParticipantCount = async () => {
      try {
        const coll = collection(db, 'registeredUsers');
        const snapshot = await getCountFromServer(coll);
        setParticipantCount(snapshot.data().count);
      } catch (err: any) {
        console.error('[Admin] Failed to load participant count:', err);
        if (err.code === 'permission-denied') {
          setParticipantCount(-1); // -1 indicates permission denied
        } else {
          setParticipantCount(-2); // -2 indicates other error
        }
      }
    };

    loadStatus();
    loadParticipantCount();
  }, []);

  // Session Attendance stats
  const [attendanceCount, setAttendanceCount] = useState<number | null>(null);
  const [exportingCsv, setExportingCsv] = useState(false);

  // Live online users
  const [onlineUsersCount, setOnlineUsersCount] = useState<number | null>(null);

  useEffect(() => {
    const fetchOnlineCount = async () => {
      try {
        const coll = collection(db, 'activeSessions');
        const snapshot = await getCountFromServer(coll);
        setOnlineUsersCount(snapshot.data().count);
      } catch (err) {
        console.error('[Admin] Failed to fetch online users count:', err);
      }
    };
    
    // Fetch immediately
    fetchOnlineCount();

    // Fetch every 15 seconds
    const interval = setInterval(fetchOnlineCount, 15000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const loadAttendanceCount = async () => {
      setAttendanceCount(null);
      try {
        const coll = collection(db, 'attendance', `session_${currentSession}`, 'attendees');
        const snapshot = await getCountFromServer(coll);
        setAttendanceCount(snapshot.data().count);
      } catch (err: any) {
        console.error(`[Admin] Failed to load attendance count for session ${currentSession}:`, err);
        if (err.code === 'permission-denied') {
          setAttendanceCount(-1);
        } else {
          setAttendanceCount(-2);
        }
      }
    };
    loadAttendanceCount();
  }, [currentSession]);

  // Single add participant
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [addingUser, setAddingUser] = useState(false);
  const [addUserMsg, setAddUserMsg] = useState('');

  // Add admin
  const [adminEmail, setAdminEmail] = useState('');
  const [adminName, setAdminName] = useState('');
  const [addingAdmin, setAddingAdmin] = useState(false);
  const [addAdminMsg, setAddAdminMsg] = useState('');

  // CSV bulk import
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [csvRows, setCsvRows] = useState<CsvRow[]>([]);
  const [csvFileName, setCsvFileName] = useState('');
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [dragOver, setDragOver] = useState(false);

  // ─── Handlers ────────────────────────────────────────────────

  // Toggle saves isLive instantly to Firestore on click
  const handleToggleLive = async () => {
    const isThisTabLive = isLive && dbLiveSession === currentSession;
    const newValue = !isThisTabLive; // If it's live, turn it off. If it's off, turn it on.
    
    setIsLive(newValue);
    if (newValue) {
      setDbLiveSession(currentSession); // Update DB tracker to this tab
    }
    setToggleSaving(true);
    
    try {
      await setDoc(doc(db, 'seminar', 'status'), {
        isLive: newValue,
        currentSession: newValue ? currentSession : dbLiveSession, // Keep the last session pointer if turning off
        sessions,
        updatedAt: new Date().toISOString(),
        updatedBy: user?.email,
      }, { merge: true });
      console.log('[Admin] ✅ isLive toggled to:', newValue, 'for session:', currentSession);
    } catch (err: unknown) {
      const error = err as { code?: string; message?: string };
      console.error('[Admin] ❌ Toggle save failed:', error.code, error.message);
      // Revert local state if save fails
      setIsLive(!newValue);
      if (newValue) setDbLiveSession(dbLiveSession);
      if (error.code === 'permission-denied') {
        alert('❌ Permission Denied — Update your Firestore Rules for the seminar collection.');
      }
    } finally {
      setToggleSaving(false);
    }
  };

  const handleSaveStream = async () => {
    setSavingStream(true);
    setSavedStream(false);
    await saveStatusPayload();
    setSavingStream(false);
    setSavedStream(true);
    setTimeout(() => setSavedStream(false), 3000);
  };

  const handleSaveMessage = async () => {
    setSavingMessage(true);
    setSavedMessage(false);
    await saveStatusPayload();
    setSavingMessage(false);
    setSavedMessage(true);
    setTimeout(() => setSavedMessage(false), 3000);
  };

  const saveStatusPayload = async () => {
    const payload = {
      isLive,
      currentSession: dbLiveSession,
      sessions,
      updatedAt: new Date().toISOString(),
      updatedBy: user?.email,
    };

    try {
      await setDoc(doc(db, 'seminar', 'status'), payload);
    } catch (err: unknown) {
      const error = err as { code?: string; message?: string };
      console.error('[Admin] ❌ Failed to save seminar/status:', error.message);
      if (error.code === 'permission-denied') {
        alert('❌ Permission Denied');
      }
    }
  };

  const handleExportAttendance = async () => {
    setExportingCsv(true);
    try {
      const coll = collection(db, 'attendance', `session_${currentSession}`, 'attendees');
      const snapshot = await getDocs(coll);
      
      let csvContent = "Name,Email,Timestamp\n";
      snapshot.forEach(docSnap => {
        const data = docSnap.data();
        const dateStr = data.timestamp ? data.timestamp.toDate().toLocaleString() : 'N/A';
        // Escape quotes and commas
        const name = `"${(data.name || '').replace(/"/g, '""')}"`;
        const email = `"${(data.email || '').replace(/"/g, '""')}"`;
        csvContent += `${name},${email},"${dateStr}"\n`;
      });

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `attendance_session_${currentSession}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

    } catch (err: any) {
      console.error('Failed to export attendance:', err);
      alert('Failed to export CSV: ' + err.message);
    } finally {
      setExportingCsv(false);
    }
  };

  const handleAddUser = async () => {
    if (!newEmail.trim()) return;
    setAddingUser(true);
    setAddUserMsg('');
    try {
      const email = newEmail.trim().toLowerCase();
      await setDoc(doc(db, 'registeredUsers', email), {
        name: newName.trim(),
        email,
        addedAt: new Date().toISOString(),
        addedBy: user?.email,
      });
      setAddUserMsg(`✓ ${email} added successfully`);
      setNewEmail('');
      setNewName('');
    } catch (err) {
      console.error(err);
      setAddUserMsg('✗ Failed to add user.');
    }
    setAddingUser(false);
  };

  const handleAddAdmin = async () => {
    if (!adminEmail.trim()) return;
    setAddingAdmin(true);
    setAddAdminMsg('');
    try {
      const email = adminEmail.trim().toLowerCase();
      await setDoc(doc(db, 'admins', email), {
        name: adminName.trim(),
        email,
        addedAt: new Date().toISOString(),
        addedBy: user?.email,
      });
      setAddAdminMsg(`✓ ${email} added as admin`);
      setAdminEmail('');
      setAdminName('');
    } catch (err) {
      console.error(err);
      setAddAdminMsg('✗ Failed to add admin. Check Firestore rules.');
    }
    setAddingAdmin(false);
  };

  // ─── CSV Parsing ─────────────────────────────────────────────

  const parseCSV = (text: string): CsvRow[] => {
    const lines = text
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) return [];

    // Detect header row — skip if first row contains common header keywords
    const firstLine = lines[0].toLowerCase();
    const hasHeader = firstLine.includes('name') || firstLine.includes('email') || firstLine.includes('timestamp');
    const dataLines = hasHeader ? lines.slice(1) : lines;

    return dataLines.map((line): CsvRow => {
      // Support comma, semicolon, or tab delimited
      const parts = line.split(/[,;\t]/).map((p) => p.trim().replace(/^["']|["']$/g, ''));

      let name = '';
      let email = '';
      let phone = '';
      let mandal = '';

      const emailIndex = parts.findIndex((p) => EMAIL_RE.test(p));

      if (emailIndex !== -1) {
        email = parts[emailIndex].toLowerCase();
        
        // Match specific form: Timestamp, Full Name, WhatsApp Contact No., Email, Mandal
        if (parts.length >= 5 && emailIndex === 3) {
          name = parts[1];
          phone = parts[2];
          mandal = parts[4];
        } 
        // Fallback for standard Name, Email
        else if (emailIndex > 0) {
          name = parts[emailIndex - 1];
        } 
        // Fallback for standard Email, Name
        else if (emailIndex === 0 && parts.length > 1) {
          name = parts[1];
        }
      } else if (parts.length === 1) {
        email = parts[0].toLowerCase();
      }

      const valid = EMAIL_RE.test(email);
      return { name, email, phone, mandal, valid, error: valid ? undefined : `Invalid email: "${email || parts.join(' ')}"` };
    });
  };

  const handleFile = (file: File) => {
    if (!file.name.endsWith('.csv') && file.type !== 'text/csv') {
      alert('Please upload a .csv file');
      return;
    }
    setCsvFileName(file.name);
    setImportResult(null);
    setImportProgress(0);

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const rows = parseCSV(text);
      setCsvRows(rows);
    };
    reader.readAsText(file);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  // ─── Bulk Import ─────────────────────────────────────────────

  const handleBulkImport = async () => {
    const validRows = csvRows.filter((r) => r.valid);
    if (validRows.length === 0) return;

    setImporting(true);
    setImportProgress(0);
    setImportResult(null);

    const result: ImportResult = { success: 0, failed: 0, errors: [] };
    const BATCH_SIZE = 400; // Firestore max is 500, stay safe

    for (let i = 0; i < validRows.length; i += BATCH_SIZE) {
      const chunk = validRows.slice(i, i + BATCH_SIZE);
      const batch = writeBatch(db);

      chunk.forEach((row) => {
        const ref = doc(db, 'registeredUsers', row.email);
        const data: any = {
          name: row.name,
          email: row.email,
          addedAt: new Date().toISOString(),
          addedBy: user?.email,
          importedViaCSV: true,
        };
        if (row.phone) data.phone = row.phone;
        if (row.mandal) data.mandal = row.mandal;

        batch.set(ref, data);
      });

      try {
        await batch.commit();
        result.success += chunk.length;
      } catch (err: unknown) {
        result.failed += chunk.length;
        const msg = err instanceof Error ? err.message : String(err);
        result.errors.push(`Batch ${Math.floor(i / BATCH_SIZE) + 1}: ${msg}`);
        console.error('Batch failed:', err);
      }

      setImportProgress(Math.round(((i + chunk.length) / validRows.length) * 100));
    }

    setImportResult(result);
    setImporting(false);
  };

  const handleClearCSV = () => {
    setCsvRows([]);
    setCsvFileName('');
    setImportResult(null);
    setImportProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const validCount = csvRows.filter((r) => r.valid).length;
  const invalidCount = csvRows.filter((r) => !r.valid).length;

  // ─── Render ───────────────────────────────────────────────────

  // If kicked by another device sign-in, show the kicked screen
  if (kicked) {
    return <KickedOutScreen onSignInAgain={signInWithGoogle} />;
  }

  return (
    <div className="admin-page">
      <div className="bg-orb bg-orb-1" />
      <Navbar />

      <main className="admin-main">
        <div className="admin-header fade-in-up">
          <div className="admin-badge">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" fill="currentColor"/>
            </svg>
            Admin Panel
          </div>
          <h1 className="admin-title">
            Seminar <span className="gradient-text">Control Centre</span>
          </h1>
          <p className="admin-sub">Manage live sessions and participant access</p>
          
          <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
            <div className="admin-badge" style={{ padding: '10px 20px', fontSize: '0.95rem', background: 'var(--bg-glass)', border: '1px solid var(--border-subtle)', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style={{ marginRight: '8px', color: 'var(--accent-1)' }}>
                <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zm14 10v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span style={{ color: 'var(--text-muted)' }}>Registered Participants: </span>
              <strong style={{ color: participantCount && participantCount < 0 ? 'var(--error-text, #ff6b6b)' : 'var(--text-primary)', marginLeft: '6px', fontSize: '1.05rem' }}>
                {participantCount === -1 ? 'Permission Denied (Update Rules)' : participantCount === -2 ? 'Error loading' : participantCount !== null ? participantCount.toLocaleString() : '...'}
              </strong>
            </div>

            <div className="admin-badge" style={{ padding: '10px 20px', fontSize: '0.95rem', background: 'var(--bg-glass)', border: '1px solid rgba(16, 185, 129, 0.3)', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
              <span style={{ display: 'inline-block', width: '8px', height: '8px', background: '#10b981', borderRadius: '50%', marginRight: '8px', boxShadow: '0 0 8px rgba(16,185,129,0.5)', animation: 'livePulse 3s ease-in-out infinite' }}></span>
              <span style={{ color: 'var(--text-muted)' }}>Currently Online: </span>
              <strong style={{ color: '#10b981', marginLeft: '6px', fontSize: '1.05rem' }}>
                {onlineUsersCount !== null ? onlineUsersCount.toLocaleString() : '...'}
              </strong>
            </div>
          </div>
        </div>

        {/* ── Broadcast Control ── */}
        <div className="admin-card glass-card fade-in-up stagger-1" style={{ position: 'relative' }}>
          {/* Loading overlay while fetching current status */}
          {statusLoading && (
            <div className="status-loading-overlay">
              <div className="spinner" style={{ width: 22, height: 22, borderWidth: 2 }} />
              <span>Loading current session status...</span>
            </div>
          )}
          <div className="admin-card-header">
            <div className="admin-card-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                <path d="M9.5 8.5L16 12L9.5 15.5V8.5Z" fill="currentColor"/>
              </svg>
            </div>
            <div>
              <h2 className="admin-card-title">Broadcast Control</h2>
              <p className="admin-card-desc">Toggle live status and set stream URL</p>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Select Session to Manage</label>
            <div className="session-selector">
              {[1, 2, 3].map((n) => (
                <button key={n} className={`session-btn ${currentSession === n ? 'session-btn--active' : ''}`} onClick={() => setCurrentSession(n)}>
                  Session {n.toString().padStart(2, '0')}
                </button>
              ))}
            </div>
          </div>

          <div className="control-row">
            <div className="control-label-group">
              <span className="control-label">Broadcast This Session</span>
              <span className="control-desc">
                {toggleSaving
                  ? 'Saving...'
                  : (isLive && dbLiveSession === currentSession)
                  ? '🔴 LIVE — This session is currently broadcasting'
                  : '⚫ Offline — Click toggle to go live'}
              </span>
            </div>
            <button
              className={`toggle-btn ${(isLive && dbLiveSession === currentSession) ? 'toggle-btn--live' : ''} ${toggleSaving ? 'toggle-btn--saving' : ''}`}
              onClick={handleToggleLive}
              disabled={toggleSaving}
              title={(isLive && dbLiveSession === currentSession) ? 'Click to end broadcast' : 'Click to go live'}
            >
              <span className="toggle-knob" />
            </button>
          </div>

          <div className="form-group">
            <label className="form-label">Live Stream URL or Embed Code</label>
            <input type="text" className="form-input" placeholder="Paste Vimeo/YouTube link or <iframe> code" value={sessions[currentSession]?.streamUrl ?? ''} onChange={(e) => setSessions({...sessions, [currentSession]: {...sessions[currentSession], streamUrl: e.target.value}})} />
            <span className="form-hint">Paste any Vimeo link, YouTube link, or raw embed code. The player is auto-generated.</span>
          </div>

          <button className={`btn-primary save-btn ${savedStream ? 'save-btn--saved' : ''}`} onClick={handleSaveStream} disabled={savingStream} style={{ marginBottom: '24px' }}>
            {savingStream ? (
              <div className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} />
            ) : savedStream ? (
              <>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                Saved!
              </>
            ) : (
              <>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z" stroke="currentColor" strokeWidth="2"/>
                  <polyline points="17 21 17 13 7 13 7 21" stroke="currentColor" strokeWidth="2"/>
                  <polyline points="7 3 7 8 15 8" stroke="currentColor" strokeWidth="2"/>
                </svg>
                Save
              </>
            )}
          </button>

          <hr style={{ border: 'none', borderTop: '1px solid var(--border-subtle)', margin: '0 0 24px 0' }} />

          <div className="form-group">
            <label className="form-label">Broadcast Message <span className="optional">(optional)</span></label>
            <input type="text" className="form-input" placeholder="e.g. Session starting in 5 minutes!" value={sessions[currentSession]?.message ?? ''} onChange={(e) => setSessions({...sessions, [currentSession]: {...sessions[currentSession], message: e.target.value}})} />
          </div>

          <button className={`btn-primary save-btn ${savedMessage ? 'save-btn--saved' : ''}`} onClick={handleSaveMessage} disabled={savingMessage}>
            {savingMessage ? (
              <div className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} />
            ) : savedMessage ? (
              <>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                Saved!
              </>
            ) : (
              <>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/>
                </svg>
                Broadcast Message
              </>
            )}
          </button>
        </div>

        {/* ── Attendance Tracker ── */}
        <div className="admin-card glass-card fade-in-up stagger-2" style={{ marginBottom: '32px' }}>
          <div className="admin-card-header" style={{ marginBottom: '0' }}>
            <div className="admin-card-icon" style={{ color: 'var(--accent-1)', background: 'rgba(56, 189, 248, 0.15)' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <circle cx="9" cy="7" r="4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <div style={{ flex: 1 }}>
              <h2 className="admin-card-title">Live Attendance: Session {currentSession}</h2>
              <p className="admin-card-desc">Track real-time sign-ins and export data</p>
            </div>
            
            <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', justifyContent: 'center' }}>
              <strong style={{ fontSize: '1.5rem', lineHeight: '1', color: attendanceCount && attendanceCount < 0 ? 'var(--error-text, #ff6b6b)' : 'var(--text-primary)' }}>
                {attendanceCount === -1 ? 'Rules Error' : attendanceCount === -2 ? 'Error' : attendanceCount !== null ? attendanceCount.toLocaleString() : '...'}
              </strong>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>Attendees</div>
            </div>
          </div>

          <button className="btn-secondary save-btn" onClick={handleExportAttendance} disabled={exportingCsv || attendanceCount === 0 || (attendanceCount ?? -1) < 0} style={{ marginTop: '20px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}>
            {exportingCsv ? (
              <div className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} />
            ) : (
              <>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>
                </svg>
                Download CSV Report
              </>
            )}
          </button>
        </div>

        {/* ── Add Single Participant ── */}
        <div className="admin-card glass-card fade-in-up stagger-2">
          <div className="admin-card-header">
            <div className="admin-card-icon admin-card-icon--green">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" stroke="currentColor" strokeWidth="2"/>
                <circle cx="9" cy="7" r="4" stroke="currentColor" strokeWidth="2"/>
                <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            </div>
            <div>
              <h2 className="admin-card-title">Add Single Participant</h2>
              <p className="admin-card-desc">Quickly add one Gmail from Google Form submissions</p>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Full Name</label>
              <input type="text" className="form-input" placeholder="Participant name" value={newName} onChange={(e) => setNewName(e.target.value)} />
            </div>
            <div className="form-group" style={{ flex: 2 }}>
              <label className="form-label">Gmail Address</label>
              <input type="email" className="form-input" placeholder="participant@gmail.com" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddUser()} />
            </div>
          </div>

          {addUserMsg && (
            <div className={`add-user-msg ${addUserMsg.startsWith('✓') ? 'add-user-msg--success' : 'add-user-msg--error'}`}>
              {addUserMsg}
            </div>
          )}

          <button className="btn-primary" onClick={handleAddUser} disabled={addingUser || !newEmail.trim()}>
            {addingUser ? <div className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> : (
              <><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/></svg>Add Participant</>
            )}
          </button>
        </div>

        {/* ── CSV Bulk Import ── */}
        <div className="admin-card glass-card fade-in-up stagger-3">
          <div className="admin-card-header">
            <div className="admin-card-icon admin-card-icon--blue">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" stroke="currentColor" strokeWidth="2"/>
                <polyline points="14 2 14 8 20 8" stroke="currentColor" strokeWidth="2"/>
                <line x1="16" y1="13" x2="8" y2="13" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                <line x1="16" y1="17" x2="8" y2="17" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                <polyline points="10 9 9 9 8 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            </div>
            <div>
              <h2 className="admin-card-title">Bulk CSV Import</h2>
              <p className="admin-card-desc">Upload a CSV file from Google Form responses — import hundreds at once</p>
            </div>
          </div>

          {/* CSV Format hint */}
          <div className="csv-format-hint">
            <span className="csv-format-label">Expected CSV format:</span>
            <code className="csv-format-code">Timestamp,Full Name,WhatsApp Contact No.,Email,Mandal{'\n'}6/11/2026 17:34:03,Ritesh,9769113234,ritesh@gmail.com,Dahisar</code>
            <span className="csv-format-note">
              Supports Google Forms format or standard <code>name,email</code> format. Header row is auto-detected and skipped.
            </span>
          </div>

          {/* Drop zone */}
          {csvRows.length === 0 && (
            <div
              className={`csv-dropzone ${dragOver ? 'csv-dropzone--active' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <input ref={fileInputRef} type="file" accept=".csv,text/csv" onChange={handleFileInput} style={{ display: 'none' }} />
              <div className="dropzone-icon">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                  <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  <polyline points="17 8 12 3 7 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  <line x1="12" y1="3" x2="12" y2="15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </div>
              <p className="dropzone-title">Drop your CSV file here</p>
              <p className="dropzone-sub">or click to browse · .csv files only</p>
            </div>
          )}

          {/* Preview table */}
          {csvRows.length > 0 && (
            <div className="csv-preview">
              <div className="csv-preview-header">
                <div className="csv-preview-stats">
                  <span className="csv-file-name">📄 {csvFileName}</span>
                  <span className="csv-stat csv-stat--total">{csvRows.length} rows</span>
                  <span className="csv-stat csv-stat--valid">✓ {validCount} valid</span>
                  {invalidCount > 0 && <span className="csv-stat csv-stat--invalid">✗ {invalidCount} invalid</span>}
                </div>
                <button className="csv-clear-btn" onClick={handleClearCSV}>Clear</button>
              </div>

              <div className="csv-table-wrap">
                <table className="csv-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {csvRows.slice(0, 50).map((row, i) => (
                      <tr key={i} className={row.valid ? '' : 'csv-row--invalid'}>
                        <td className="csv-td-num">{i + 1}</td>
                        <td>{row.name || <span className="csv-empty">—</span>}</td>
                        <td className="csv-td-email">{row.email}</td>
                        <td>
                          {row.valid
                            ? <span className="csv-valid-badge">✓ Valid</span>
                            : <span className="csv-invalid-badge">✗ {row.error}</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {csvRows.length > 50 && (
                  <div className="csv-table-overflow">
                    + {csvRows.length - 50} more rows not shown in preview
                  </div>
                )}
              </div>

              {/* Progress bar */}
              {importing && (
                <div className="import-progress">
                  <div className="progress-label">
                    <span>Importing...</span>
                    <span>{importProgress}%</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${importProgress}%` }} />
                  </div>
                </div>
              )}

              {/* Result */}
              {importResult && (
                <div className={`import-result ${importResult.failed === 0 ? 'import-result--success' : 'import-result--partial'}`}>
                  <div className="import-result-row">
                    <span>✓ {importResult.success} participants imported successfully</span>
                    {importResult.failed > 0 && <span>✗ {importResult.failed} failed</span>}
                  </div>
                  {importResult.errors.map((e, i) => (
                    <div key={i} className="import-result-error">{e}</div>
                  ))}
                </div>
              )}

              {/* Import button */}
              {!importResult && (
                <button
                  className="btn-primary"
                  onClick={handleBulkImport}
                  disabled={importing || validCount === 0}
                >
                  {importing ? (
                    <><div className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} />Importing {validCount} participants...</>
                  ) : (
                    <>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                        <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                        <polyline points="17 8 12 3 7 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        <line x1="12" y1="3" x2="12" y2="15" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                      </svg>
                      Import {validCount} Participants to Firestore
                    </>
                  )}
                </button>
              )}

              {importResult && (
                <button className="btn-secondary" style={{ marginTop: 16 }} onClick={handleClearCSV}>Upload another file</button>
              )}
            </div>
          )}
        </div>

        {/* ── Manage Admins ── */}
        <div className="admin-card glass-card fade-in-up stagger-4">
          <div className="admin-card-header">
            <div className="admin-card-icon admin-card-icon--purple">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" fill="currentColor"/>
              </svg>
            </div>
            <div>
              <h2 className="admin-card-title">Manage Admins</h2>
              <p className="admin-card-desc">Add admin accounts — stored in Firestore, no code changes needed</p>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Full Name</label>
              <input type="text" className="form-input" placeholder="Admin name" value={adminName} onChange={(e) => setAdminName(e.target.value)} />
            </div>
            <div className="form-group" style={{ flex: 2 }}>
              <label className="form-label">Admin Gmail</label>
              <input type="email" className="form-input" placeholder="admin@gmail.com" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddAdmin()} />
            </div>
          </div>

          {addAdminMsg && (
            <div className={`add-user-msg ${addAdminMsg.startsWith('✓') ? 'add-user-msg--success' : 'add-user-msg--error'}`}>
              {addAdminMsg}
            </div>
          )}

          <button className="btn-primary" onClick={handleAddAdmin} disabled={addingAdmin || !adminEmail.trim()}>
            {addingAdmin ? <div className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> : (
              <><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/></svg>Add Admin</>
            )}
          </button>

          <div className="import-hint glass-card">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
              <path d="M12 8v4M12 16h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            <span>
              Admins are stored in Firestore under <strong>admins/&#123;email&#125;</strong>.
              The first admin must be added manually via Firebase Console. After that,
              admins can be added from here.
            </span>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminPage;
