import React, { createContext, useContext, useState, useEffect } from 'react';
import API from '../utils/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  console.log('AuthProvider initializing');
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    let mounted = true;

    const checkAuthStatus = async () => {
      console.log('Checking auth status...');
      if (!mounted) return;
      
      setAuthError(null);
      const token = localStorage.getItem('token');
      console.log('Token found:', !!token);
      
      if (token) {
        try {
          console.log('Verifying token with backend...');
          const response = await API.get('/auth/verify');
          const userData = response.data;
          console.log('Token verified successfully, user data:', userData);
          
          // Update stored user data
          localStorage.setItem('user', JSON.stringify(userData));
          setUser(userData);
        } catch (error) {
          console.error('Token verification failed:', error.message);
          if (error.response) {
            console.error('Server response:', error.response.data);
            console.error('Status code:', error.response.status);
            setAuthError(`Server Error: ${error.response.data.message || 'Authentication failed'}`);
          } else if (error.request) {
            console.error('No response received from server');
            setAuthError('Unable to connect to the server. Please check your internet connection.');
          } else {
            console.error('Error setting up request:', error.message);
            setAuthError('An unexpected error occurred. Please try again.');
          }
          
          // Clear invalid auth data
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setUser(null);
        }
      } else {
        console.log('No token found, setting user to null');
        setUser(null);
      }
      if (mounted) {
        setLoading(false);
      }
    };

    checkAuthStatus();
    
    return () => {
      mounted = false;
    };
  }, []);

  const login = async (email, password) => {
    try {
      const response = await API.post('/auth/login', { email, password });
      const userData = response.data;
      
      localStorage.setItem('token', userData.token);
      localStorage.setItem('user', JSON.stringify(userData));
      setUser(userData);
      
      return { 
        success: true,
        user: userData 
      };
    } catch (error) {
      return { 
        success: false, 
        message: error.response?.data?.message || 'Login failed' 
      };
    }
  };

  const register = async (userData) => {
    try {
      const response = await API.post('/auth/register', userData);
      const user = response.data;
      
      localStorage.setItem('token', user.token);
      localStorage.setItem('user', JSON.stringify(user));
      setUser(user);
      
      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        message: error.response?.data?.message || 'Registration failed' 
      };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    authError
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};