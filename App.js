import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Login from './components/Login';
import UserDashboard from './components/UserDashboard';
import AdminDashboard from './components/AdminDashboard';

function App() {
  console.log('App component rendering');
  const { user, loading, authError } = useAuth();
  const [error, setError] = useState(null);

  useEffect(() => {
    console.log('App useEffect running, loading:', loading);
    // Check if the backend server is accessible
    const checkServer = async () => {
      try {
        console.log('Checking server health...');
        const healthResponse = await fetch('http://localhost:5000/api/health');
        if (!healthResponse.ok) {
          throw new Error('Health check failed');
        }
        const healthData = await healthResponse.json();
        console.log('Server health:', healthData);

        if (localStorage.getItem('token')) {
          console.log('Checking server connection...');
          const response = await fetch('http://localhost:5000/api/auth/verify', {
            headers: {
              'Accept': 'application/json',
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          });
          console.log('Server response status:', response.status);
          
          if (!response.ok) {
            throw new Error(`Server responded with status: ${response.status}`);
          }
          
          const data = await response.json();
          console.log('Server response:', data);
        }
      } catch (err) {
        console.error('Server connection error:', err);
        if (err.message === 'Health check failed' || err.message === 'Failed to fetch') {
          setError('Unable to connect to the server. Please ensure the backend is running.');
        } else {
          setError('Authentication failed. Please try logging in again.');
        }
      }
    };

    if (loading) {
      checkServer();
    }
  }, [loading]);

  console.log('App render state - loading:', loading, 'error:', error, 'user:', user);

  if (loading) {
    return (
      <div className="loading">
        <div>Loading... Please wait while we connect to the server.</div>
        <div className="loading-spinner"></div>
      </div>
    );
  }

  if (error || authError) {
    return (
      <div className="error-container">
        <h2>Connection Error</h2>
        <p>{error || authError}</p>
        <button onClick={() => window.location.reload()}>Retry</button>
      </div>
    );
  }

  return (
    <div className="App">
      <Routes>
        {/* Public route */}
        <Route 
          path="/login" 
          element={!user ? <Login /> : <Navigate to={user.role === 'admin' ? '/admin-dashboard' : '/user-dashboard'} />} 
        />
        
        {/* Protected admin route */}
        <Route 
          path="/admin-dashboard/*" 
          element={
            user?.role === 'admin' ? (
              <AdminDashboard />
            ) : (
              <Navigate to={user ? '/user-dashboard' : '/login'} />
            )
          } 
        />
        
        {/* Protected user route */}
        <Route 
          path="/user-dashboard/*" 
          element={
            user && user.role !== 'admin' ? (
              <UserDashboard />
            ) : (
              <Navigate to={user?.role === 'admin' ? '/admin-dashboard' : '/login'} />
            )
          } 
        />
        
        {/* Default redirect */}
        <Route 
          path="/" 
          element={
            <Navigate to={
              !user ? '/login' : 
              user.role === 'admin' ? '/admin-dashboard' : '/user-dashboard'
            } />
          } 
        />
        
        {/* Catch all route */}
        <Route 
          path="*" 
          element={
            <Navigate to={
              !user ? '/login' : 
              user.role === 'admin' ? '/admin-dashboard' : '/user-dashboard'
            } />
          } 
        />
      </Routes>
    </div>
  );
}

export default App;