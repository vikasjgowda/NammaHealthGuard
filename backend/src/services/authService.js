const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const dbService = require('./databaseService');

class AuthService {
  constructor() {
    this.jwtSecret = process.env.JWT_SECRET || 'nammahealthguard-secret-key-2025';
    this.jwtExpiresIn = process.env.JWT_EXPIRES_IN || '1h';
    this.sessionTimeout = 60 * 60 * 1000; // 1 hour in milliseconds
    this.maxLoginAttempts = 5;
  }

  // Password hashing
  async hashPassword(password) {
    const saltRounds = 12;
    return await bcrypt.hash(password, saltRounds);
  }

  async verifyPassword(password, hash) {
    return await bcrypt.compare(password, hash);
  }

  // JWT token generation
  generateToken(user) {
    const payload = {
      userId: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      organization: user.organization
    };

    return jwt.sign(payload, this.jwtSecret, { expiresIn: this.jwtExpiresIn });
  }

  // JWT token verification
  verifyToken(token) {
    try {
      return jwt.verify(token, this.jwtSecret);
    } catch (error) {
      throw new Error('Invalid or expired token');
    }
  }

  // Session token generation (for database storage)
  generateSessionToken() {
    return crypto.randomBytes(64).toString('hex');
  }

  // User authentication
  async authenticateUser(email, password, ipAddress, userAgent) {
    try {
      // Get user by email only
      const user = await dbService.getUserByEmail(email);

      if (!user) {
        throw new Error('User not found');
      }

      // Verify password
      const isValidPassword = await this.verifyPassword(password, user.password_hash);
      if (!isValidPassword) {
        // Log failed attempt
        await dbService.auditLog(
          user.id,
          'login_failed',
          'user',
          user.id.toString(),
          'Invalid password',
          ipAddress,
          userAgent
        );
        throw new Error('Invalid credentials');
      }

      // Update last login and create audit log
      await dbService.updateUserLastLogin(user.id, ipAddress);

      // Create session
      const sessionToken = this.generateSessionToken();
      const expiresAt = new Date(Date.now() + this.sessionTimeout).toISOString();

      await dbService.createSession(
        user.id,
        sessionToken,
        expiresAt,
        ipAddress,
        userAgent
      );

      // Generate JWT token
      const jwtToken = this.generateToken(user);

      // Return user data (without sensitive information)
      const { password_hash, ...userData } = user;

      return {
        user: userData,
        token: jwtToken,
        sessionToken: sessionToken,
        expiresAt: expiresAt
      };

    } catch (error) {
      throw error;
    }
  }

  // User registration
  async registerUser(userData) {
    const { username, email, password, full_name, role = 'viewer', organization, phone } = userData;

    // Validate required fields
    if (!username || !email || !password || !full_name) {
      throw new Error('All required fields must be provided');
    }

    // Check if user already exists
    const existingUser = await dbService.getUserByUsername(username) ||
                         await dbService.getUserByEmail(email);

    if (existingUser) {
      throw new Error('Username or email already exists');
    }

    // Hash password
    const passwordHash = await this.hashPassword(password);

    // Create user
    const userId = await dbService.createUser({
      username,
      email,
      password_hash: passwordHash,
      full_name,
      role,
      organization,
      phone
    });

    // Log registration
    await dbService.auditLog(
      userId,
      'register',
      'user',
      userId.toString(),
      'User account created',
      null,
      null
    );

    return { userId, message: 'User registered successfully' };
  }

  // Token validation middleware helper
  async validateToken(token) {
    try {
      // First verify JWT
      const decoded = this.verifyToken(token);

      // Then check if user still exists and is active
      const user = await dbService.getUserById(decoded.userId);
      if (!user || !user.is_active) {
        throw new Error('User not found or inactive');
      }

      return {
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          full_name: user.full_name,
          role: user.role,
          organization: user.organization
        },
        tokenData: decoded
      };
    } catch (error) {
      throw error;
    }
  }

  // Session validation
  async validateSession(sessionToken) {
    try {
      const session = await dbService.getSessionByToken(sessionToken);
      if (!session) {
        throw new Error('Invalid or expired session');
      }

      return session;
    } catch (error) {
      throw error;
    }
  }

  // Logout
  async logout(token) {
    try {
      // Try to delete from sessions table
      await dbService.deleteSession(token);

      // Also log the logout
      try {
        const decoded = jwt.decode(token);
        if (decoded && decoded.userId) {
          await dbService.auditLog(
            decoded.userId,
            'logout',
            'user',
            decoded.userId.toString(),
            'User logged out',
            null,
            null
          );
        }
      } catch (auditError) {
        // Ignore audit errors during logout
        console.warn('Could not log logout audit:', auditError.message);
      }

      return { message: 'Logged out successfully' };
    } catch (error) {
      throw error;
    }
  }

  // Password change
  async changePassword(userId, currentPassword, newPassword) {
    try {
      // Get user
      const user = await dbService.getUserById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Verify current password
      const isValidCurrentPassword = await this.verifyPassword(currentPassword, user.password_hash);
      if (!isValidCurrentPassword) {
        throw new Error('Current password is incorrect');
      }

      // Hash new password
      const newPasswordHash = await this.hashPassword(newPassword);

      // Update password
      await dbService.run(
        'UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [newPasswordHash, userId]
      );

      // Log password change
      await dbService.auditLog(
        userId,
        'password_change',
        'user',
        userId.toString(),
        'Password changed',
        null,
        null
      );

      return { message: 'Password changed successfully' };
    } catch (error) {
      throw error;
    }
  }

  // User management (admin functions)
  async updateUser(userId, updateData, adminUserId) {
    try {
      const { full_name, role, organization, phone, is_active } = updateData;

      const updateFields = [];
      const updateValues = [];

      if (full_name !== undefined) {
        updateFields.push('full_name = ?');
        updateValues.push(full_name);
      }

      if (role !== undefined) {
        // Validate role
        const validRoles = ['admin', 'health_officer', 'supervisor', 'viewer'];
        if (!validRoles.includes(role)) {
          throw new Error('Invalid role');
        }
        updateFields.push('role = ?');
        updateValues.push(role);
      }

      if (organization !== undefined) {
        updateFields.push('organization = ?');
        updateValues.push(organization);
      }

      if (phone !== undefined) {
        updateFields.push('phone = ?');
        updateValues.push(phone);
      }

      if (is_active !== undefined) {
        updateFields.push('is_active = ?');
        updateValues.push(is_active ? 1 : 0);
      }

      if (updateFields.length === 0) {
        throw new Error('No valid fields to update');
      }

      updateFields.push('updated_at = CURRENT_TIMESTAMP');
      updateValues.push(userId);

      const sql = `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`;
      await dbService.run(sql, updateValues);

      // Log the update
      await dbService.auditLog(
        adminUserId,
        'user_update',
        'user',
        userId.toString(),
        `User updated: ${Object.keys(updateData).join(', ')}`,
        null,
        null
      );

      return { message: 'User updated successfully' };
    } catch (error) {
      throw error;
    }
  }

  // Get user profile
  async getUserProfile(userId) {
    try {
      const user = await dbService.getUserById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Remove sensitive data
      const { password_hash, ...profile } = user;
      return profile;
    } catch (error) {
      throw error;
    }
  }

  // Role-based access control helpers
  hasRole(userRole, requiredRole) {
    const roleHierarchy = {
      'viewer': 1,
      'supervisor': 2,
      'health_officer': 3,
      'admin': 4
    };

    return roleHierarchy[userRole] >= roleHierarchy[requiredRole];
  }

  canAccessResource(userRole, resource, action) {
    // Define permissions based on roles
    const permissions = {
      'viewer': {
        'predictions': ['read'],
        'wards': ['read'],
        'weather': ['read']
      },
      'supervisor': {
        'predictions': ['read', 'create'],
        'wards': ['read'],
        'weather': ['read'],
        'reports': ['read']
      },
      'health_officer': {
        'predictions': ['read', 'create', 'update'],
        'wards': ['read', 'update'],
        'weather': ['read'],
        'reports': ['read', 'create'],
        'alerts': ['create', 'update']
      },
      'admin': {
        '*': ['*'] // Admin can do everything
      }
    };

    const userPermissions = permissions[userRole];
    if (!userPermissions) return false;

    // Check for wildcard permissions
    if (userPermissions['*'] && userPermissions['*'].includes('*')) {
      return true;
    }

    const resourcePermissions = userPermissions[resource];
    if (!resourcePermissions) return false;

    return resourcePermissions.includes(action) || resourcePermissions.includes('*');
  }

  // Cleanup expired sessions (maintenance function)
  async cleanupExpiredSessions() {
    try {
      const result = await dbService.cleanupExpiredSessions();
      console.log(`Cleaned up ${result.changes} expired sessions`);
      return result;
    } catch (error) {
      console.error('Error cleaning up expired sessions:', error);
      throw error;
    }
  }
}

// Export singleton instance
const authService = new AuthService();

module.exports = authService;
