const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Normalize legacy or custom role names into one of: Owner, Manager, Employee.
 */
const normalizeRole = (role = '') => {
  const value = String(role).trim().toLowerCase();
  if (value === 'owner') return 'Owner';
  if (value === 'manager' || value === 'sales manager') return 'Manager';
  return 'Employee';
};

/**
 * Verify JWT Bearer token and attach the authenticated user to req.user.
 */
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Not authorized, no token provided' });
    }

    const token = authHeader.split(' ')[1];
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ message: 'Not authorized, invalid token' });
    }

    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(401).json({ message: 'Not authorized, user not found' });
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Restrict route access to specific normalized roles.
 */
const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  const userRole = normalizeRole(req.user?.role);
  if (!allowedRoles.includes(userRole)) {
    return res.status(403).json({
      message: `Access denied: ${userRole} role does not have permission for this action`,
    });
  }
  next();
};

module.exports = {
  normalizeRole,
  protect,
  authorizeRoles,
};
