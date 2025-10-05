const jwt = require('jsonwebtoken');
const User = require('../models/User');

const auth = async (req, res, next) => {
  try {
    // Check if Authorization header exists
    const authHeader = req.header('Authorization');
    if (!authHeader) {
      console.log('Missing Authorization header');
      return res.status(401).json({ 
        message: 'No token provided',
        detail: 'Authorization header is missing'
      });
    }

    // Check if it's a Bearer token
    if (!authHeader.startsWith('Bearer ')) {
      console.log('Invalid token format:', authHeader);
      return res.status(401).json({ 
        message: 'Invalid token format',
        detail: 'Token must be a Bearer token'
      });
    }

    const token = authHeader.replace('Bearer ', '').trim();
    if (!token) {
      console.log('Empty token after Bearer prefix');
      return res.status(401).json({ 
        message: 'No token provided',
        detail: 'Token is empty'
      });
    }

    if (!/^[A-Za-z0-9-_]*\.[A-Za-z0-9-_]*\.[A-Za-z0-9-_]*$/.test(token)) {
      console.log('Malformed JWT token format:', token);
      return res.status(401).json({
        message: 'Invalid token format',
        detail: 'Token does not match JWT format'
      });
    }

    try {
      if (!process.env.JWT_SECRET) {
        throw new Error('JWT_SECRET is not defined');
      }
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      console.log('Token decoded successfully:', decoded);
      const user = await User.findById(decoded.id);
      
      if (!user) {
        return res.status(401).json({ 
          message: 'Authentication failed',
          detail: 'User not found'
        });
      }

      req.user = user;
      next();
    } catch (jwtError) {
      if (jwtError.name === 'TokenExpiredError') {
        return res.status(401).json({ 
          message: 'Token expired',
          detail: 'Please log in again'
        });
      }
      throw jwtError;
    }
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(401).json({ 
      message: 'Authentication failed',
      detail: 'Invalid or malformed token'
    });
  }
};

const adminAuth = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
};

module.exports = { auth, adminAuth };