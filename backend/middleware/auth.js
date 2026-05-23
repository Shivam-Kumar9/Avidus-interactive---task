import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      // Get token from header
      token = req.headers.authorization.split(' ')[1];

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET  );

      // Get user from token and exclude password
      req.user = await User.findById(decoded.id).select('-password');

      if (!req.user) {
        return res.status(401).json({ message: 'User not found. Authorization denied.' });
      }

      // Check if user status is Inactive
      if (req.user.status === 'Inactive') {
        return res.status(403).json({ message: 'Your account is deactivated. Contact an administrator.' });
      }

      next();
    } catch (error) {
      console.error(error);
      return res.status(401).json({ message: 'Invalid authentication token. Authorization denied.' });
    }
  }

  if (!token) {
    return res.status(401).json({ message: 'No authentication token provided. Authorization denied.' });
  }
};

// Restrict access to specific roles (e.g., 'Admin')
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Role (${req.user ? req.user.role : 'Guest'}) is not authorized to access this route.`,
      });
    }
    next();
  };
};
