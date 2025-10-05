import axios from 'axios';

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  timeout: 5000, // 5 second timeout
  withCredentials: true
});

// Add retry logic for failed requests
API.interceptors.response.use(undefined, async (err) => {
  const { config, message } = err;
  if (!config || !config.retry) {
    return Promise.reject(err);
  }
  
  // Retry up to 3 times
  config.retry -= 1;
  
  if (config.retry === 0) {
    console.error('API request failed after retries:', message);
    return Promise.reject(err);
  }

  console.log(`Retrying API request to ${config.url} (${config.retry} attempts left)`);
  await new Promise(resolve => setTimeout(resolve, 1000));
  return API(config);
});

// Add auth token to requests
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  
  // Log request details for debugging
  console.log('API Request:', {
    url: config.url,
    method: config.method,
    hasToken: !!token
  });
  
  if (!token) {
    console.warn('No auth token found in localStorage');
    // Only redirect for authenticated routes
    if (!window.location.pathname.includes('login') && !window.location.pathname.includes('register')) {
      window.location.href = '/login';
    }
  } else {
    // Validate token format before sending
    if (!/^[A-Za-z0-9-_]*\.[A-Za-z0-9-_]*\.[A-Za-z0-9-_]*$/.test(token)) {
      console.error('Invalid token format in localStorage');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
      return Promise.reject(new Error('Invalid token format'));
    }
    config.headers.Authorization = `Bearer ${token.trim()}`;
  }
  return config;
}, (error) => {
  console.error('Request interceptor error:', error);
  return Promise.reject(error);
});

// Handle API response errors
API.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    
    // Handle authentication errors
    if (error.response?.status === 401) {
      const errorMessage = error.response.data?.message;
      
      // Clear auth data
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      
      // Show error message
      if (errorMessage) {
        // You could use a toast notification here
        console.error('Auth Error:', errorMessage);
      }
      
      // Redirect to login if not already there
      if (!window.location.pathname.includes('login')) {
        window.location.href = '/login';
      }
    }
    
    return Promise.reject(error);
  }
);

export default API;