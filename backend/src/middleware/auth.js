const authService = require('../services/authService');

// Authentication middleware
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Access token required',
        message: 'Please provide a valid authentication token',
        timestamp: new Date().toISOString()
      });
    }

    // Validate token
    const authData = await authService.validateToken(token);

    // Attach user data to request
    req.user = authData.user;
    req.tokenData = authData.tokenData;

    // Add audit logging for API access
    if (req.user && req.user.id) {
      // Log API access (but not for health checks to avoid spam)
      if (req.path !== '/health') {
        try {
          await require('../services/databaseService').auditLog(
            req.user.id,
            'api_access',
            req.method + ' ' + req.path,
            null,
            `API endpoint accessed: ${req.method} ${req.originalUrl}`,
            req.ip || req.connection.remoteAddress,
            req.headers['user-agent']
          );
        } catch (auditError) {
          // Don't fail the request if audit logging fails
          console.warn('Audit logging failed:', auditError.message);
        }
      }
    }

    next();
  } catch (error) {
    console.error('Authentication error:', error.message);

    return res.status(401).json({
      success: false,
      error: 'Invalid token',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
};

// Role-based authorization middleware
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
        message: 'Please authenticate first',
        timestamp: new Date().toISOString()
      });
    }

    // Check if user has required role
    const hasRequiredRole = allowedRoles.some(role => {
      if (role.includes(':')) {
        // Handle hierarchical roles like 'health_officer+'
        const [baseRole, modifier] = role.split(':');
        if (modifier === '+') {
          return authService.hasRole(req.user.role, baseRole);
        }
      }
      return req.user.role === role;
    });

    if (!hasRequiredRole) {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions',
        message: `Access denied. Required roles: ${allowedRoles.join(', ')}`,
        userRole: req.user.role,
        timestamp: new Date().toISOString()
      });
    }

    next();
  };
};

// Resource-based authorization middleware
const authorizeResource = (resource, action) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
        message: 'Please authenticate first',
        timestamp: new Date().toISOString()
      });
    }

    // Check if user can access this resource with the specified action
    if (!authService.canAccessResource(req.user.role, resource, action)) {
      return res.status(403).json({
        success: false,
        error: 'Access denied',
        message: `You don't have permission to ${action} ${resource}`,
        userRole: req.user.role,
        requiredPermission: `${resource}:${action}`,
        timestamp: new Date().toISOString()
      });
    }

    next();
  };
};

// Admin-only middleware
const requireAdmin = authorizeRoles('admin');

// Health officer and admin middleware
const requireHealthOfficer = authorizeRoles('health_officer', 'admin');

// Supervisor and above middleware
const requireSupervisor = authorizeRoles('supervisor', 'health_officer', 'admin');

// Rate limiting helper (basic implementation)
const createRateLimiter = (maxRequests = 100, windowMs = 15 * 60 * 1000) => {
  const requests = new Map();

  return (req, res, next) => {
    const key = req.ip || req.connection.remoteAddress;
    const now = Date.now();
    const windowStart = now - windowMs;

    // Get existing requests for this IP
    let userRequests = requests.get(key) || [];

    // Remove old requests outside the window
    userRequests = userRequests.filter(timestamp => timestamp > windowStart);

    // Check if limit exceeded
    if (userRequests.length >= maxRequests) {
      return res.status(429).json({
        success: false,
        error: 'Rate limit exceeded',
        message: `Too many requests. Maximum ${maxRequests} requests per ${windowMs / 1000} seconds.`,
        retryAfter: Math.ceil((userRequests[0] + windowMs - now) / 1000),
        timestamp: new Date().toISOString()
      });
    }

    // Add current request
    userRequests.push(now);
    requests.set(key, userRequests);

    // Set rate limit headers
    res.set({
      'X-RateLimit-Limit': maxRequests,
      'X-RateLimit-Remaining': Math.max(0, maxRequests - userRequests.length),
      'X-RateLimit-Reset': new Date(now + windowMs).toISOString()
    });

    next();
  };
};

// Input validation middleware
const validateInput = (schema) => {
  return (req, res, next) => {
    // Basic input validation - can be extended with libraries like Joi or Yup
    const errors = [];

    if (schema.body) {
      for (const [field, rules] of Object.entries(schema.body)) {
        const value = req.body[field];

        if (rules.required && (value === undefined || value === null || value === '')) {
          errors.push(`${field} is required`);
        }

        if (value !== undefined && value !== null && value !== '') {
          if (rules.type && typeof value !== rules.type) {
            errors.push(`${field} must be of type ${rules.type}`);
          }

          if (rules.minLength && value.length < rules.minLength) {
            errors.push(`${field} must be at least ${rules.minLength} characters long`);
          }

          if (rules.maxLength && value.length > rules.maxLength) {
            errors.push(`${field} must not exceed ${rules.maxLength} characters`);
          }

          if (rules.pattern && !rules.pattern.test(value)) {
            errors.push(`${field} format is invalid`);
          }

          if (rules.enum && !rules.enum.includes(value)) {
            errors.push(`${field} must be one of: ${rules.enum.join(', ')}`);
          }
        }
      }
    }

    if (schema.params) {
      for (const [field, rules] of Object.entries(schema.params)) {
        const value = req.params[field];

        if (rules.required && (value === undefined || value === null || value === '')) {
          errors.push(`${field} parameter is required`);
        }

        if (rules.pattern && value && !rules.pattern.test(value)) {
          errors.push(`${field} parameter format is invalid`);
        }
      }
    }

    if (schema.query) {
      for (const [field, rules] of Object.entries(schema.query)) {
        const value = req.query[field];

        if (rules.required && (value === undefined || value === null || value === '')) {
          errors.push(`${field} query parameter is required`);
        }

        if (rules.enum && value && !rules.enum.includes(value)) {
          errors.push(`${field} must be one of: ${rules.enum.join(', ')}`);
        }
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        message: errors.join(', '),
        timestamp: new Date().toISOString()
      });
    }

    next();
  };
};

// Request logging middleware
const logRequest = (req, res, next) => {
  const start = Date.now();

  // Log when request finishes
  res.on('finish', () => {
    const duration = Date.now() - start;
    const user = req.user ? `${req.user.username} (${req.user.role})` : 'anonymous';

    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} - ${res.statusCode} - ${duration}ms - User: ${user} - IP: ${req.ip || req.connection.remoteAddress}`);
  });

  next();
};

// Error handling middleware
const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  // Don't leak sensitive information in production
  const isDevelopment = process.env.NODE_ENV === 'development';

  let statusCode = 500;
  let message = 'Internal server error';

  // Handle specific error types
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = err.message;
  } else if (err.name === 'UnauthorizedError') {
    statusCode = 401;
    message = 'Unauthorized';
  } else if (err.message.includes('not found')) {
    statusCode = 404;
    message = err.message;
  } else if (err.message.includes('permission') || err.message.includes('access denied')) {
    statusCode = 403;
    message = 'Forbidden';
  }

  res.status(statusCode).json({
    success: false,
    error: err.name || 'ServerError',
    message: isDevelopment ? err.message : message,
    ...(isDevelopment && { stack: err.stack }),
    timestamp: new Date().toISOString()
  });
};

module.exports = {
  authenticateToken,
  authorizeRoles,
  authorizeResource,
  requireAdmin,
  requireHealthOfficer,
  requireSupervisor,
  createRateLimiter,
  validateInput,
  logRequest,
  errorHandler
};
