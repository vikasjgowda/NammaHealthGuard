-- NammaHealthGuard Database Schema
-- SQLite database for production-ready malaria surveillance system

-- Enable foreign keys
PRAGMA foreign_keys = ON;

-- Users table for authentication
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role TEXT DEFAULT 'viewer' CHECK (role IN ('admin', 'health_officer', 'supervisor', 'viewer')),
    organization VARCHAR(100),
    phone VARCHAR(20),
    is_active BOOLEAN DEFAULT 1,
    last_login DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Sessions table for managing user sessions
CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    session_token VARCHAR(255) UNIQUE NOT NULL,
    expires_at DATETIME NOT NULL,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Wards table (replacing the GeoJSON file approach)
CREATE TABLE IF NOT EXISTS wards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ward_id VARCHAR(10) UNIQUE NOT NULL,
    ward_name VARCHAR(100) NOT NULL,
    ward_no INTEGER NOT NULL,
    zone VARCHAR(50) NOT NULL,
    population_density INTEGER NOT NULL,
    elevation DECIMAL(8,2),
    water_body_proximity DECIMAL(3,2),
    land_use VARCHAR(20) DEFAULT 'residential',
    area_km2 DECIMAL(5,2),
    latitude DECIMAL(10,6) NOT NULL,
    longitude DECIMAL(10,6) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Predictions table for storing AI predictions
CREATE TABLE IF NOT EXISTS predictions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ward_id VARCHAR(10) NOT NULL,
    prediction DECIMAL(5,2) NOT NULL,
    risk_level TEXT NOT NULL CHECK (risk_level IN ('low', 'moderate', 'high', 'critical')),
    confidence TEXT NOT NULL CHECK (confidence IN ('high', 'medium', 'low')),
    horizon TEXT NOT NULL CHECK (horizon IN ('1week', '2week')),
    weather_temperature DECIMAL(5,2),
    weather_humidity DECIMAL(5,2),
    weather_rainfall DECIMAL(5,2),
    weather_pressure DECIMAL(7,2),
    weather_wind_speed DECIMAL(5,2),
    model_version VARCHAR(20),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ward_id) REFERENCES wards(ward_id) ON DELETE CASCADE
);

-- Weather cache table
CREATE TABLE IF NOT EXISTS weather_cache (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    location VARCHAR(100) NOT NULL,
    data TEXT NOT NULL,
    cache_type TEXT NOT NULL CHECK (cache_type IN ('current', 'forecast', 'historical')),
    expires_at DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(location, cache_type)
);

-- Audit log table for tracking user actions
CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    action VARCHAR(100) NOT NULL,
    resource VARCHAR(100),
    resource_id VARCHAR(50),
    details TEXT,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- System settings table
CREATE TABLE IF NOT EXISTS system_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT,
    setting_type TEXT DEFAULT 'string' CHECK (setting_type IN ('string', 'number', 'boolean', 'json')),
    description TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(session_token);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_wards_zone ON wards(zone);
CREATE INDEX IF NOT EXISTS idx_wards_ward_id ON wards(ward_id);
CREATE INDEX IF NOT EXISTS idx_predictions_ward_horizon ON predictions(ward_id, horizon);
CREATE INDEX IF NOT EXISTS idx_predictions_created ON predictions(created_at);
CREATE INDEX IF NOT EXISTS idx_weather_cache_expires ON weather_cache(expires_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at);

-- Insert default system settings
INSERT OR IGNORE INTO system_settings (setting_key, setting_value, setting_type, description) VALUES
('system_name', 'NammaHealthGuard', 'string', 'Name of the malaria surveillance system'),
('version', '1.0.0', 'string', 'Current system version'),
('maintenance_mode', 'false', 'boolean', 'Whether the system is in maintenance mode'),
('max_login_attempts', '5', 'number', 'Maximum failed login attempts before lockout'),
('session_timeout', '3600000', 'number', 'Session timeout in milliseconds (1 hour)'),
('weather_cache_ttl', '1800000', 'number', 'Weather cache TTL in milliseconds (30 minutes)'),
('prediction_cache_ttl', '900000', 'number', 'Prediction cache TTL in milliseconds (15 minutes)');

-- Insert default admin user (password: admin - CHANGE THIS IN PRODUCTION!)
-- Password hash for 'admin' (bcrypt, 12 rounds)
INSERT OR IGNORE INTO users (username, email, password_hash, full_name, role, organization) VALUES
('admin', 'admin@nammahealthguard.com', '$2a$12$WKT49as.ZNDskX3fsIoHD.Lhfc11sj0k0tyqDi/HynXSTIdOS/e6W', 'System Administrator', 'admin', 'NammaHealthGuard');

-- Insert ward data from our GeoJSON (sample of first 20 wards for demo)
INSERT OR IGNORE INTO wards (ward_id, ward_name, ward_no, zone, population_density, elevation, water_body_proximity, land_use, area_km2, latitude, longitude) VALUES
('B001', 'Adugodi', 1, 'Bommanahalli', 18500, 850, 0.3, 'residential', 2.1, 12.9438, 77.6072),
('B002', 'Agaram', 2, 'Bommanahalli', 16200, 870, 0.4, 'residential', 1.8, 12.9350, 77.6200),
('B003', 'Amruthahalli', 3, 'Dasarahalli', 14500, 920, 0.6, 'residential', 2.3, 13.0750, 77.5950),
('B004', 'Anjanapura', 4, 'Bommanahalli', 19800, 820, 0.2, 'residential', 2.7, 12.8580, 77.5600),
('B005', 'Arakere', 5, 'Bommanahalli', 17500, 840, 0.3, 'residential', 1.9, 12.8800, 77.5750),
('B006', 'Ashok Nagar', 6, 'Shantinagar', 22500, 900, 0.1, 'mixed', 1.5, 12.9730, 77.6100),
('B007', 'Attur', 7, 'Yelahanka', 13200, 880, 0.7, 'residential', 3.2, 13.0950, 77.5750),
('B008', 'Bapuji Nagar', 8, 'Shantinagar', 19500, 910, 0.2, 'residential', 1.7, 12.9560, 77.6250),
('B009', 'Basavanagudi', 9, 'Shantinagar', 24800, 880, 0.4, 'mixed', 2.8, 12.9400, 77.5750),
('B010', 'Basaveshwara Nagar', 10, 'Rajajinagar', 21500, 930, 0.3, 'residential', 2.2, 12.9950, 77.5400),
('B011', 'Begur', 11, 'Bommanahalli', 16800, 830, 0.5, 'residential', 3.1, 12.8740, 77.6260),
('B012', 'Bellandur', 12, 'Mahadevapura', 18900, 920, 0.8, 'mixed', 4.2, 12.9260, 77.6760),
('B013', 'Benson Town', 13, 'Shantinagar', 18200, 950, 0.1, 'residential', 1.6, 12.9940, 77.6040),
('B014', 'Bharathi Nagar', 14, 'Shantinagar', 22100, 890, 0.2, 'residential', 1.9, 12.9320, 77.5870),
('B015', 'Bidrahalli', 15, 'Dasarahalli', 12400, 940, 0.9, 'residential', 3.8, 13.0740, 77.5850),
('B016', 'Bommanahalli', 16, 'Bommanahalli', 19800, 860, 0.4, 'mixed', 2.5, 12.9030, 77.6250),
('B017', 'BTM Layout', 17, 'Bommanahalli', 23400, 850, 0.2, 'mixed', 2.9, 12.9150, 77.6100),
('B018', 'Byatarayanapura', 18, 'Dasarahalli', 15800, 910, 0.6, 'residential', 2.7, 13.0650, 77.5950),
('B019', 'Chamarajpet', 19, 'Shantinagar', 26500, 870, 0.3, 'mixed', 1.4, 12.9590, 77.5630),
('B020', 'Chandapura', 20, 'Bommanahalli', 14200, 780, 0.8, 'residential', 4.1, 12.8000, 77.7200);
