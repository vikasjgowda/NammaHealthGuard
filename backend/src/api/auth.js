const express = require('express');
const router = express.Router();
const authService = require('../services/authService');
const dbService = require('../services/databaseService');
const {
  authenticateToken,
  authorizeRoles,
  requireAdmin,
  createRateLimiter,
  validateInput,
  logRequest
} = require('../middleware/auth');

// Rate limiter for auth endpoints (stricter limits)
const authRateLimiter = createRateLimiter(10, 15 * 60 * 1000); // 10 requests per 15 minutes

// Apply rate limiting and request logging to all auth routes
router.use(authRateLimiter);
router.use(logRequest);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: User login
 *     description: Authenticate user and return JWT token
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: User email address
 *               password:
 *                 type: string
 *                 format: password
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     user:
 *                       $ref: '#/components/schemas/User'
 *                     token:
 *                       type: string
 *                     expiresAt:
 *                       type: string
 *                       format: date-time
 *                 message:
 *                   type: string
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       401:
 *         description: Invalid credentials
 *       429:
 *         description: Rate limit exceeded
 */
router.post('/login', validateInput({
  body: {
    email: { required: true, type: 'string', minLength: 1 },
    password: { required: true, type: 'string', minLength: 1 }
  }
}), async (req, res) => {
  try {
    const { email, password } = req.body;
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.headers['user-agent'];

    const authResult = await authService.authenticateUser(email, password, ipAddress, userAgent);

    res.json({
      success: true,
      data: {
        user: authResult.user,
        token: authResult.token,
        expiresAt: authResult.expiresAt
      },
      message: 'Login successful',
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Login error:', error.message);

    // Don't reveal if user exists or not for security
    res.status(401).json({
      success: false,
      error: 'Authentication failed',
      message: 'Invalid username or password',
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: User logout
 *     description: Invalidate user session
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logout successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       401:
 *         description: Invalid token
 */
router.post('/logout', authenticateToken, async (req, res) => {
  try {
    const token = req.headers.authorization.split(' ')[1];
    await authService.logout(token);

    res.json({
      success: true,
      message: 'Logged out successfully',
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Logout error:', error.message);

    // Still return success even if logout cleanup fails
    res.json({
      success: true,
      message: 'Logged out successfully',
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: User registration
 *     description: Register a new user account
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - username
 *               - email
 *               - password
 *               - full_name
 *             properties:
 *               username:
 *                 type: string
 *                 minLength: 3
 *                 maxLength: 50
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 8
 *               full_name:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 100
 *               role:
 *                 type: string
 *                 enum: [viewer, supervisor, health_officer]
 *                 default: viewer
 *               organization:
 *                 type: string
 *                 maxLength: 100
 *               phone:
 *                 type: string
 *                 maxLength: 20
 *     responses:
 *       201:
 *         description: Registration successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       400:
 *         description: Validation failed
 *       409:
 *         description: User already exists
 */
router.post('/register', validateInput({
  body: {
    username: {
      required: true,
      type: 'string',
      minLength: 3,
      maxLength: 50,
      pattern: /^[a-zA-Z0-9_]+$/
    },
    email: {
      required: true,
      type: 'string',
      pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    },
    password: {
      required: true,
      type: 'string',
      minLength: 8
    },
    full_name: {
      required: true,
      type: 'string',
      minLength: 2,
      maxLength: 100
    },
    role: {
      enum: ['viewer', 'supervisor', 'health_officer']
    },
    organization: {
      type: 'string',
      maxLength: 100
    },
    phone: {
      type: 'string',
      maxLength: 20
    }
  }
}), async (req, res) => {
  try {
    const userData = req.body;

    // Only allow self-registration for viewer/supervisor roles
    // Admin/health_officer accounts must be created by admin
    if (userData.role && ['admin', 'health_officer'].includes(userData.role)) {
      return res.status(403).json({
        success: false,
        error: 'Registration not allowed',
        message: 'Please contact administrator to create accounts with elevated privileges',
        timestamp: new Date().toISOString()
      });
    }

    // Default role to viewer if not specified
    userData.role = userData.role || 'viewer';

    const result = await authService.registerUser(userData);

    res.status(201).json({
      success: true,
      message: result.message,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Registration error:', error.message);

    if (error.message.includes('already exists')) {
      return res.status(409).json({
        success: false,
        error: 'Registration failed',
        message: error.message,
        timestamp: new Date().toISOString()
      });
    }

    res.status(400).json({
      success: false,
      error: 'Registration failed',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Get current user profile
 *     description: Retrieve current authenticated user's profile
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Profile retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/User'
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       401:
 *         description: Not authenticated
 */
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const profile = await authService.getUserProfile(req.user.id);

    res.json({
      success: true,
      data: profile,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Get profile error:', error.message);

    res.status(500).json({
      success: false,
      error: 'Failed to retrieve profile',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * @swagger
 * /api/auth/change-password:
 *   post:
 *     summary: Change user password
 *     description: Change the current user's password
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - current_password
 *               - new_password
 *             properties:
 *               current_password:
 *                 type: string
 *                 format: password
 *               new_password:
 *                 type: string
 *                 format: password
 *                 minLength: 8
 *     responses:
 *       200:
 *         description: Password changed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Current password incorrect
 */
router.post('/change-password', authenticateToken, validateInput({
  body: {
    current_password: { required: true, type: 'string', minLength: 1 },
    new_password: { required: true, type: 'string', minLength: 8 }
  }
}), async (req, res) => {
  try {
    const { current_password, new_password } = req.body;

    // Prevent password reuse
    if (current_password === new_password) {
      return res.status(400).json({
        success: false,
        error: 'Invalid password',
        message: 'New password must be different from current password',
        timestamp: new Date().toISOString()
      });
    }

    await authService.changePassword(req.user.id, current_password, new_password);

    res.json({
      success: true,
      message: 'Password changed successfully',
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Change password error:', error.message);

    if (error.message.includes('incorrect')) {
      return res.status(401).json({
        success: false,
        error: 'Authentication failed',
        message: 'Current password is incorrect',
        timestamp: new Date().toISOString()
      });
    }

    res.status(400).json({
      success: false,
      error: 'Password change failed',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * @swagger
 * /api/auth/users:
 *   get:
 *     summary: Get all users
 *     description: Retrieve list of all users (admin only)
 *     tags: [User Management]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Users retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/User'
 *                 metadata:
 *                   type: object
 *                   properties:
 *                     total_users:
 *                       type: integer
 *                     active_users:
 *                       type: integer
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       403:
 *         description: Insufficient permissions
 */
router.get('/users', requireAdmin, async (req, res) => {
  try {
    const users = await dbService.getAllUsers();
    const activeUsers = users.filter(u => u.is_active).length;

    res.json({
      success: true,
      data: users,
      metadata: {
        total_users: users.length,
        active_users: activeUsers
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Get users error:', error.message);

    res.status(500).json({
      success: false,
      error: 'Failed to retrieve users',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * @swagger
 * /api/auth/users/{id}:
 *   put:
 *     summary: Update user
 *     description: Update user information (admin only)
 *     tags: [User Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               full_name:
 *                 type: string
 *                 maxLength: 100
 *               role:
 *                 type: string
 *                 enum: [viewer, supervisor, health_officer, admin]
 *               organization:
 *                 type: string
 *                 maxLength: 100
 *               phone:
 *                 type: string
 *                 maxLength: 20
 *               is_active:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: User updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: User not found
 */
router.put('/users/:id', requireAdmin, validateInput({
  params: {
    id: { required: true, pattern: /^\d+$/ }
  },
  body: {
    full_name: { type: 'string', maxLength: 100 },
    role: { enum: ['viewer', 'supervisor', 'health_officer', 'admin'] },
    organization: { type: 'string', maxLength: 100 },
    phone: { type: 'string', maxLength: 20 },
    is_active: { type: 'boolean' }
  }
}), async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const updateData = req.body;

    // Prevent admin from deactivating themselves
    if (userId === req.user.id && updateData.is_active === false) {
      return res.status(400).json({
        success: false,
        error: 'Invalid operation',
        message: 'Cannot deactivate your own account',
        timestamp: new Date().toISOString()
      });
    }

    await authService.updateUser(userId, updateData, req.user.id);

    res.json({
      success: true,
      message: 'User updated successfully',
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Update user error:', error.message);

    if (error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
        message: error.message,
        timestamp: new Date().toISOString()
      });
    }

    res.status(400).json({
      success: false,
      error: 'Update failed',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * @swagger
 * /api/auth/audit-logs:
 *   get:
 *     summary: Get audit logs
 *     description: Retrieve audit logs for security monitoring (admin only)
 *     tags: [Audit]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 1000
 *           default: 100
 *       - in: query
 *         name: user_id
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Audit logs retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/AuditLog'
 *                 metadata:
 *                   type: object
 *                   properties:
 *                     total_logs:
 *                       type: integer
 *                     limit:
 *                       type: integer
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       403:
 *         description: Insufficient permissions
 */
router.get('/audit-logs', requireAdmin, validateInput({
  query: {
    limit: { type: 'number', min: 1, max: 1000 },
    user_id: { pattern: /^\d+$/ }
  }
}), async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const userId = req.query.user_id ? parseInt(req.query.user_id) : null;

    const auditLogs = await dbService.getAuditLogs(limit, userId);

    res.json({
      success: true,
      data: auditLogs,
      metadata: {
        total_logs: auditLogs.length,
        limit: limit
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Get audit logs error:', error.message);

    res.status(500).json({
      success: false,
      error: 'Failed to retrieve audit logs',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

module.exports = router;
