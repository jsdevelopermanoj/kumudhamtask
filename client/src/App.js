import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import LeaveRequestForm from './pages/LeaveRequestForm';
import LeaveBalance from './pages/LeaveBalance';
import PrivateRoute from './components/PrivateRoute';

function App() {
  return (
    <Router>
      <AuthProvider>
        <div className="min-h-screen bg-gray-50">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/dashboard" element={
              <PrivateRoute>
                <Dashboard />
              </PrivateRoute>
            } />
            <Route path="/leave-request/new" element={
              <PrivateRoute>
                <LeaveRequestForm />
              </PrivateRoute>
            } />
            <Route path="/leave-request/edit/:id" element={
              <PrivateRoute>
                <LeaveRequestForm />
              </PrivateRoute>
            } />
            <Route path="/leave-balance" element={
              <PrivateRoute>
                <LeaveBalance />
              </PrivateRoute>
            } />
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </div>
      </AuthProvider>
    </Router>
  );
}

export default App;