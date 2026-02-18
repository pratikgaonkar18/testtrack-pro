const authMiddleware = require('./authMiddleware');

// Higher-order function to create role checking middleware
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    authMiddleware(req, res, () => {
      const userRole = req.user.role || 'tester';
      if (!allowedRoles.includes(userRole)) {
        return res.status(403).json({ 
          message: `Access denied. Required role: ${allowedRoles.join(' or ')}` 
        });
      }
      next();
    });
  };
}

module.exports = { requireRole };