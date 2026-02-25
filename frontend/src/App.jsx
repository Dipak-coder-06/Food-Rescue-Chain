import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DonationProvider } from './context/DonationContext';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import DonorHome from './pages/DonorHome';
import DonatePage from './pages/DonatePage';
import MyDonationsPage from './pages/MyDonationsPage';
import NGOMapPage from './pages/NGOMapPage';
import NGOClaimedPage from './pages/NGOClaimedPage';
import ScannerPage from './pages/ScannerPage';
import LandingPage from './pages/LandingPage';

// Protected route wrapper
function ProtectedRoute({ children, requiredRole }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: '100vh', background: 'var(--bg-primary)', flexDirection: 'column', gap: 16,
      }}>
        <div style={{
          width: 48, height: 48, borderRadius: '50%',
          border: '3px solid var(--border-subtle)',
          borderTop: '3px solid var(--accent-green)',
          animation: 'spin 0.8s linear infinite',
        }} />
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Loading...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to={user.role === 'donor' ? '/donor' : '/ngo'} replace />;
  }
  return children;
}

// Role redirect after login
function RoleRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'donor' ? '/donor' : '/ngo'} replace />;
}

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={user ? <RoleRedirect /> : <LandingPage />} />
      <Route path="/login" element={user ? <RoleRedirect /> : <Login />} />
      <Route path="/register" element={user ? <RoleRedirect /> : <Register />} />

      {/* Donor routes */}
      <Route path="/donor" element={
        <ProtectedRoute requiredRole="donor">
          <DonorHome />
        </ProtectedRoute>
      } />
      <Route path="/donor/donate" element={
        <ProtectedRoute requiredRole="donor">
          <DonatePage />
        </ProtectedRoute>
      } />
      <Route path="/donor/my-donations" element={
        <ProtectedRoute requiredRole="donor">
          <MyDonationsPage />
        </ProtectedRoute>
      } />
      <Route path="/donor/dashboard" element={
        <ProtectedRoute requiredRole="donor">
          <DonorHome />
        </ProtectedRoute>
      } />

      {/* NGO routes */}
      <Route path="/ngo" element={
        <ProtectedRoute requiredRole="ngo">
          <NGOMapPage />
        </ProtectedRoute>
      } />
      <Route path="/ngo/claimed" element={
        <ProtectedRoute requiredRole="ngo">
          <NGOClaimedPage />
        </ProtectedRoute>
      } />
      <Route path="/ngo/scanner" element={
        <ProtectedRoute requiredRole="ngo">
          <ScannerPage />
        </ProtectedRoute>
      } />
      <Route path="/ngo/dashboard" element={
        <ProtectedRoute requiredRole="ngo">
          <NGOClaimedPage />
        </ProtectedRoute>
      } />

      {/* Catch all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <DonationProvider>
          <AppRoutes />
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: 'var(--bg-card)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '12px',
                fontSize: '14px',
                fontFamily: "'Inter', sans-serif",
                boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
              },
              success: {
                iconTheme: { primary: '#00d97e', secondary: '#050914' },
              },
              error: {
                iconTheme: { primary: '#ff4757', secondary: '#fff' },
              },
            }}
          />
        </DonationProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
