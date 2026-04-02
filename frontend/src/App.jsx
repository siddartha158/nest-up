import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext.jsx';

import Login from './pages/Login.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import MemberDashboard from './pages/MemberDashboard.jsx';
import WorkItems from './pages/WorkItems.jsx';
import Users from './pages/Users.jsx';
import Dependencies from './pages/Dependencies.jsx';
import Navbar from './components/Navbar.jsx';

// Protected route wrapper
function PrivateRoute({ children, requireAdmin = false }) {
  const { isAuthenticated, isAdmin } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requireAdmin && !isAdmin) {
    return <Navigate to="/member/dashboard" replace />;
  }

  return children;
}

// Layout with navbar
function AppLayout({ children }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="pt-16">
        {children}
      </main>
    </div>
  );
}

// Root redirect based on auth
function RootRedirect() {
  const { isAuthenticated, isAdmin } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={isAdmin ? '/admin/dashboard' : '/member/dashboard'} replace />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<Login />} />

      {/* Admin routes */}
      <Route
        path="/admin/dashboard"
        element={
          <PrivateRoute requireAdmin>
            <AppLayout>
              <AdminDashboard />
            </AppLayout>
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/work-items"
        element={
          <PrivateRoute requireAdmin>
            <AppLayout>
              <WorkItems />
            </AppLayout>
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <PrivateRoute requireAdmin>
            <AppLayout>
              <Users />
            </AppLayout>
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/dependencies"
        element={
          <PrivateRoute requireAdmin>
            <AppLayout>
              <Dependencies />
            </AppLayout>
          </PrivateRoute>
        }
      />

      {/* Member routes */}
      <Route
        path="/member/dashboard"
        element={
          <PrivateRoute>
            <AppLayout>
              <MemberDashboard />
            </AppLayout>
          </PrivateRoute>
        }
      />

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
