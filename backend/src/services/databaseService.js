const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs').promises;

class DatabaseService {
  constructor() {
    this.db = null;
    this.dbPath = path.join(__dirname, '../../database/nammahealthguard.db');
    this.schemaPath = path.join(__dirname, '../../database/schema.sql');
    this.initialized = false;
  }

  async initialize() {
    if (this.initialized) return;

    try {
      // Ensure database directory exists
      const dbDir = path.dirname(this.dbPath);
      await fs.mkdir(dbDir, { recursive: true });

      // Create database connection
      this.db = new sqlite3.Database(this.dbPath);

      // Enable foreign keys
      await this.run('PRAGMA foreign_keys = ON');

      // Initialize schema
      await this.initializeSchema();

      // Create indexes for performance
      await this.createIndexes();

      this.initialized = true;
      console.log('✅ Database initialized successfully');
    } catch (error) {
      console.error('❌ Database initialization failed:', error);
      throw error;
    }
  }

  async initializeSchema() {
    try {
      const schemaSQL = await fs.readFile(this.schemaPath, 'utf8');

      // Split schema into individual statements, handling multi-line statements
      const statements = [];
      let currentStatement = '';
      let inMultiLineComment = false;

      const lines = schemaSQL.split('\n');

      for (const line of lines) {
        const trimmedLine = line.trim();

        // Handle multi-line comments
        if (trimmedLine.startsWith('/*')) {
          inMultiLineComment = true;
        }
        if (inMultiLineComment) {
          if (trimmedLine.endsWith('*/')) {
            inMultiLineComment = false;
          }
          continue;
        }

        // Skip single-line comments and empty lines
        if (trimmedLine.startsWith('--') || trimmedLine === '') {
          continue;
        }

        // Add line to current statement
        currentStatement += line + '\n';

        // Check if statement is complete (ends with semicolon)
        if (trimmedLine.endsWith(';')) {
          // Remove the trailing newline and semicolon for processing
          const cleanStatement = currentStatement.trim();
          if (cleanStatement && !cleanStatement.startsWith('--')) {
            statements.push(cleanStatement);
          }
          currentStatement = '';
        }
      }

      // Execute CREATE TABLE statements first
      const createTableStatements = statements.filter(stmt =>
        stmt.toUpperCase().includes('CREATE TABLE')
      );

      const otherStatements = statements.filter(stmt =>
        !stmt.toUpperCase().includes('CREATE TABLE')
      );

      // Execute table creation first
      for (const statement of createTableStatements) {
        await this.run(statement);
      }

      // Then execute other statements (indexes, inserts, etc.)
      for (const statement of otherStatements) {
        await this.run(statement);
      }

      console.log('✅ Database schema initialized');
    } catch (error) {
      console.error('❌ Schema initialization failed:', error);
      throw error;
    }
  }

  async createIndexes() {
    const indexes = [
      'CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)',
      'CREATE INDEX IF NOT EXISTS idx_users_username ON users(username)',
      'CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(session_token)',
      'CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at)',
      'CREATE INDEX IF NOT EXISTS idx_wards_zone ON wards(zone)',
      'CREATE INDEX IF NOT EXISTS idx_wards_ward_id ON wards(ward_id)',
      'CREATE INDEX IF NOT EXISTS idx_predictions_ward_horizon ON predictions(ward_id, horizon)',
      'CREATE INDEX IF NOT EXISTS idx_predictions_created ON predictions(created_at)',
      'CREATE INDEX IF NOT EXISTS idx_weather_cache_expires ON weather_cache(expires_at)',
      'CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id)',
      'CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at)'
    ];

    for (const indexSQL of indexes) {
      await this.run(indexSQL);
    }
  }

  // Generic database methods
  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ lastID: this.lastID, changes: this.changes });
        }
      });
    });
  }

  get(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  all(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // User methods
  async createUser(userData) {
    const { username, email, password_hash, full_name, role = 'viewer', organization, phone } = userData;

    const sql = `
      INSERT INTO users (username, email, password_hash, full_name, role, organization, phone)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    const result = await this.run(sql, [username, email, password_hash, full_name, role, organization, phone]);
    return result.lastID;
  }

  async getUserById(id) {
    return await this.get('SELECT * FROM users WHERE id = ?', [id]);
  }

  async getUserByUsername(username) {
    return await this.get('SELECT * FROM users WHERE username = ? AND is_active = 1', [username]);
  }

  async getUserByEmail(email) {
    return await this.get('SELECT * FROM users WHERE email = ? AND is_active = 1', [email]);
  }

  async updateUserLastLogin(userId, ipAddress) {
    await this.run(
      'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?',
      [userId]
    );

    // Log the login
    await this.auditLog(userId, 'login', 'user', userId.toString(), 'User logged in', ipAddress);
  }

  async getAllUsers() {
    return await this.all(`
      SELECT id, username, email, full_name, role, organization, phone, is_active, last_login, created_at
      FROM users
      ORDER BY created_at DESC
    `);
  }

  // Session methods
  async createSession(userId, sessionToken, expiresAt, ipAddress, userAgent) {
    const sql = `
      INSERT INTO sessions (user_id, session_token, expires_at, ip_address, user_agent)
      VALUES (?, ?, ?, ?, ?)
    `;

    return await this.run(sql, [userId, sessionToken, expiresAt, ipAddress, userAgent]);
  }

  async getSessionByToken(token) {
    return await this.get(`
      SELECT s.*, u.username, u.email, u.full_name, u.role, u.organization
      FROM sessions s
      JOIN users u ON s.user_id = u.id
      WHERE s.session_token = ? AND s.expires_at > CURRENT_TIMESTAMP AND u.is_active = 1
    `, [token]);
  }

  async deleteSession(token) {
    return await this.run('DELETE FROM sessions WHERE session_token = ?', [token]);
  }

  async cleanupExpiredSessions() {
    return await this.run('DELETE FROM sessions WHERE expires_at <= CURRENT_TIMESTAMP');
  }

  // Ward methods
  async getAllWards() {
    return await this.all(`
      SELECT ward_id, ward_name, ward_no, zone, population_density, elevation,
             water_body_proximity, land_use, area_km2, latitude, longitude
      FROM wards
      ORDER BY ward_no
    `);
  }

  async getWardById(wardId) {
    return await this.get('SELECT * FROM wards WHERE ward_id = ?', [wardId]);
  }

  async createWard(wardData) {
    const { ward_id, ward_name, ward_no, zone, population_density, elevation,
            water_body_proximity, land_use, area_km2, latitude, longitude } = wardData;

    const sql = `
      INSERT INTO wards (ward_id, ward_name, ward_no, zone, population_density, elevation,
                        water_body_proximity, land_use, area_km2, latitude, longitude)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    return await this.run(sql, [ward_id, ward_name, ward_no, zone, population_density, elevation,
                               water_body_proximity, land_use, area_km2, latitude, longitude]);
  }

  // Prediction methods
  async savePredictions(predictions, horizon) {
    const sql = `
      INSERT INTO predictions (ward_id, prediction, risk_level, confidence, horizon,
                              weather_temperature, weather_humidity, weather_rainfall,
                              weather_pressure, weather_wind_speed, model_version)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    for (const prediction of predictions) {
      await this.run(sql, [
        prediction.ward_id,
        prediction.prediction,
        prediction.risk_level,
        prediction.confidence || 'high',
        horizon,
        prediction.weather_temperature,
        prediction.weather_humidity,
        prediction.weather_rainfall,
        prediction.weather_pressure,
        prediction.weather_wind_speed,
        prediction.model_version || '1.0.0'
      ]);
    }
  }

  async getLatestPredictions(horizon = '1week', limit = null) {
    let sql = `
      SELECT p.*, w.ward_name, w.zone
      FROM predictions p
      JOIN wards w ON p.ward_id = w.ward_id
      WHERE p.horizon = ?
      ORDER BY p.created_at DESC
    `;

    const params = [horizon];

    if (limit) {
      sql += ' LIMIT ?';
      params.push(limit);
    }

    return await this.all(sql, params);
  }

  async getPredictionsByWard(wardId, horizon = null) {
    let sql = `
      SELECT * FROM predictions
      WHERE ward_id = ?
    `;
    const params = [wardId];

    if (horizon) {
      sql += ' AND horizon = ?';
      params.push(horizon);
    }

    sql += ' ORDER BY created_at DESC LIMIT 10';

    return await this.all(sql, params);
  }

  // Weather cache methods
  async getCachedWeather(location, cacheType) {
    return await this.get(`
      SELECT * FROM weather_cache
      WHERE location = ? AND cache_type = ? AND expires_at > CURRENT_TIMESTAMP
    `, [location, cacheType]);
  }

  async setCachedWeather(location, cacheType, data, ttlMs = 1800000) { // 30 minutes default
    const expiresAt = new Date(Date.now() + ttlMs).toISOString();

    await this.run(`
      INSERT OR REPLACE INTO weather_cache (location, cache_type, data, expires_at)
      VALUES (?, ?, ?, ?)
    `, [location, cacheType, JSON.stringify(data), expiresAt]);
  }

  async cleanupExpiredCache() {
    return await this.run('DELETE FROM weather_cache WHERE expires_at <= CURRENT_TIMESTAMP');
  }

  // Audit log methods
  async auditLog(userId, action, resource, resourceId, details, ipAddress, userAgent = null) {
    const sql = `
      INSERT INTO audit_logs (user_id, action, resource, resource_id, details, ip_address, user_agent)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    return await this.run(sql, [userId, action, resource, resourceId, details, ipAddress, userAgent]);
  }

  async getAuditLogs(limit = 100, userId = null) {
    let sql = `
      SELECT a.*, u.username, u.full_name
      FROM audit_logs a
      LEFT JOIN users u ON a.user_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (userId) {
      sql += ' AND a.user_id = ?';
      params.push(userId);
    }

    sql += ' ORDER BY a.created_at DESC LIMIT ?';
    params.push(limit);

    return await this.all(sql, params);
  }

  // System settings methods
  async getSystemSetting(key) {
    const result = await this.get('SELECT * FROM system_settings WHERE setting_key = ?', [key]);
    return result ? this.parseSettingValue(result.setting_value, result.setting_type) : null;
  }

  async setSystemSetting(key, value, type = 'string', description = '') {
    await this.run(`
      INSERT OR REPLACE INTO system_settings (setting_key, setting_value, setting_type, description)
      VALUES (?, ?, ?, ?)
    `, [key, JSON.stringify(value), type, description]);
  }

  parseSettingValue(value, type) {
    try {
      const parsed = JSON.parse(value);
      switch (type) {
        case 'number': return Number(parsed);
        case 'boolean': return Boolean(parsed);
        case 'json': return parsed;
        default: return parsed;
      }
    } catch {
      return value;
    }
  }

  // Database maintenance
  async vacuum() {
    return await this.run('VACUUM');
  }

  async getDatabaseStats() {
    const tables = await this.all(`
      SELECT name FROM sqlite_master
      WHERE type='table' AND name NOT LIKE 'sqlite_%'
    `);

    const stats = {};

    for (const table of tables) {
      const count = await this.get(`SELECT COUNT(*) as count FROM ${table.name}`);
      stats[table.name] = count.count;
    }

    return stats;
  }

  async close() {
    if (this.db) {
      await new Promise((resolve) => {
        this.db.close((err) => {
          if (err) console.error('Error closing database:', err);
          resolve();
        });
      });
    }
  }
}

// Export singleton instance
const dbService = new DatabaseService();

module.exports = dbService;
