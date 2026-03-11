import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './components/Login';
import { SsoLogin } from './components/SsoLogin';
import Dashboard from './components/Dashboard';
import ProductionLotModule from './components/ProductionLotModule';
import { setAuthToken } from './services/api';
import { SsoHandler } from './services/ssoHandler';

function App() {
  const [token, setToken] = useState(() => localStorage.getItem('token') ?? '');
  const [userId, setUserId] = useState(() => localStorage.getItem('userId') ?? '');
  const [role, setRole] = useState(() => localStorage.getItem('role') ?? '');
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    const storedToken = localStorage.getItem('token');
    const storedUserId = localStorage.getItem('userId');
    const storedRole = localStorage.getItem('role');
    return Boolean(storedToken && storedUserId && storedRole);
  });

  useEffect(() => {
    setAuthToken(token || null);
  }, [token]);

  const handleLogin = (newToken: string, newUserId: string, newRole: string) => {
    setToken(newToken);
    setUserId(newUserId);
    setRole(newRole);
    setAuthToken(newToken);
    setIsAuthenticated(true);

    localStorage.setItem('token', newToken);
    localStorage.setItem('userId', newUserId);
    localStorage.setItem('role', newRole);

    console.log(`[App] User logged in: ${newUserId}`);
  };

  const handleLogout = () => {
    setToken('');
    setUserId('');
    setRole('');
    setAuthToken(null);
    setIsAuthenticated(false);

    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    localStorage.removeItem('role');

    console.log('[App] User logged out');
  };

  return (
    <Router>
      <Routes>
        {/* SSO route - handles token from WPortal */}
        <Route
          path="/sso-login"
          element={
            SsoHandler.hasSsoToken() ? (
              <SsoLogin onLogin={handleLogin} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* Regular login route */}
        <Route
          path="/login"
          element={
            isAuthenticated ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Login onLogin={handleLogin} />
            )
          }
        />

        {/* Protected dashboard route */}
        <Route
          path="/dashboard/*"
          element={
            isAuthenticated ? (
              <Dashboard userId={userId} role={role} token={token} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        <Route
          path="/ProductionLot"
          element={
            isAuthenticated ? (
              <ProductionLotModule userId={userId} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* Default redirect */}
        <Route
          path="/"
          element={
            isAuthenticated ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
      </Routes>
    </Router>
  );
}

export default App;