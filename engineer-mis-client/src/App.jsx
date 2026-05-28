import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import AppLayout from './layouts/AppLayout';

import Login          from './pages/Login';
import Register       from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword  from './pages/ResetPassword';
import Dashboard      from './pages/Dashboard';
import Engineers      from './pages/Engineers';
import Upload         from './pages/Upload';
import Vendors        from './pages/Vendors';
import Technologies   from './pages/Technologies';
import Bin            from './pages/Bin';
import Analytics        from './pages/Analytics';
import UserManagement  from './pages/UserManagement';

function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login"           element={user ? <Navigate to="/dashboard" replace /> : <Login />} />
      <Route path="/register"        element={user ? <Navigate to="/dashboard" replace /> : <Register />} />
      <Route path="/forgot-password" element={user ? <Navigate to="/dashboard" replace /> : <ForgotPassword />} />
      {/* reset-password must be public regardless of session — the token is the auth mechanism */}
      <Route path="/reset-password"  element={<ResetPassword />} />

      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard"    element={<Dashboard />} />
        <Route path="/engineers"    element={<Engineers />} />
        <Route path="/analytics"    element={<ProtectedRoute adminOnly><Analytics /></ProtectedRoute>} />
        <Route path="/upload"       element={<ProtectedRoute adminOnly><Upload /></ProtectedRoute>} />
        <Route path="/bin"          element={<ProtectedRoute adminOnly><Bin /></ProtectedRoute>} />
        <Route path="/vendors"      element={<ProtectedRoute adminOnly><Vendors /></ProtectedRoute>} />
        <Route path="/technologies" element={<ProtectedRoute adminOnly><Technologies /></ProtectedRoute>} />
        <Route path="/users"        element={<ProtectedRoute adminOnly><UserManagement /></ProtectedRoute>} />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
