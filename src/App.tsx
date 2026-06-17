import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import LandingPage from './pages/LandingPage';
import DashboardPage from './pages/DashboardPage';
import AdminPage from './pages/AdminPage';
import NotRegisteredPage from './pages/NotRegisteredPage';
import LoadingScreen from './components/LoadingScreen';

const AppRoutes: React.FC = () => {
  const { user, role, loading } = useAuth();

  if (loading) return <LoadingScreen />;

  // Not signed in → landing
  if (!user) return <LandingPage />;

  // Admin → can access both /dashboard and /admin
  if (role === 'admin') {
    return (
      <Routes>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    );
  }

  if (role === 'registered') {
    return (
      <Routes>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    );
  }

  if (role === 'unregistered') {
    return <NotRegisteredPage />;
  }

  return <LoadingScreen />;
};

const App: React.FC = () => {
  return (
    <>
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
      <Analytics />
    </>
  );
};

export default App;
