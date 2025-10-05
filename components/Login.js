import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const { login, register } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'user'
  });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const result = isLogin 
        ? await login(formData.email, formData.password)
        : await register(formData);

      if (result.success) {
        // Navigate based on user role
        if (result.user?.role === 'admin') {
          window.location.href = '/admin-dashboard';
        } else {
          window.location.href = '/user-dashboard';
        }
      } else {
        setMessage(result.message);
      }
    } catch (error) {
      setMessage('An error occurred. Please try again.');
    }
    
    setLoading(false);
  };

  return (
    <div className="login-container">
      <form className="login-form" onSubmit={handleSubmit}>
        <div className="login-header">
          <img 
            src="/login-logo.png" 
            alt="Login" 
            className="login-logo"
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgdmlld0JveD0iMCAwIDEwMCAxMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjEwMCIgaGVpZ2h0PSIxMDAiIGZpbGw9IiM2NjdlZWEiLz48cGF0aCBkPSJNNTAgMjVDMzguOTU0MyAyNSAzMCAzMy45NTQzIDMwIDQ1QzMwIDUyLjUyMTQgMzQuMjE0MyA1OS4xMDcxIDQwLjM1NzEgNjIuODU3MUM0MC4zMjE0IDY1LjY0MjkgMzkuMzIxNCA2OC4yNSAzNy41IDcwLjE3ODZDNDEuMjg1NyA2OS43NSA0NC44MjE0IDY4LjMyMTQgNDcuNjc4NiA2NS45Mjg2QzQ4LjQyODYgNjYuMDM1NyA0OS4yMTQzIDY2LjA3MTQgNTAgNjYuMDcxNEM2MS4wNzE0IDY2LjA3MTQgNzAgNTcuMTE3OSA3MCA0Nk03MCA0NkM3MCAzMy45NTQzIDYxLjA3MTQgMjUgNTAgMjUiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS13aWR0aD0iMiIvPjwvc3ZnPg=='
            }}
          />
          <h2>{isLogin ? 'Login' : 'Register'}</h2>
        </div>
        
        {message && (
          <div style={{ color: 'red', marginBottom: '1rem', textAlign: 'center' }}>
            {message}
          </div>
        )}

        {!isLogin && (
          <div className="form-group">
            <label>Name</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required={!isLogin}
            />
          </div>
        )}

        <div className="form-group">
          <label>Email</label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            required
          />
        </div>

          <div className="form-group">
            <label>Password</label>
            <div className="password-input-container">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={formData.password}
                onChange={handleChange}
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>        {!isLogin && (
          <div className="form-group">
            <label>Role</label>
            <select name="role" value={formData.role} onChange={handleChange}>
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        )}

        <button type="submit" className="btn" disabled={loading}>
          {loading ? 'Please wait...' : (isLogin ? 'Login' : 'Register')}
        </button>

        <div className="auth-switch">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <button 
            type="button" 
            onClick={() => setIsLogin(!isLogin)}
          >
            {isLogin ? 'Register' : 'Login'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default Login;