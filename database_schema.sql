-- Smart Complaint Portal Database Schema
-- Compatible with SQLite (default) and PostgreSQL

CREATE TABLE IF NOT EXISTS users (
    user_id VARCHAR(36) PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) DEFAULT '',
    email VARCHAR(150) DEFAULT '',
    phone VARCHAR(40) DEFAULT '',
    role VARCHAR(20) NOT NULL DEFAULT 'user', -- user, volunteer, admin
    token VARCHAR(128) NOT NULL,
    impact_score INTEGER DEFAULT 50,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS clusters (
    cluster_id VARCHAR(36) PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    location_name VARCHAR(200) DEFAULT 'Unknown Location',
    category VARCHAR(50) DEFAULT 'Infrastructure',
    latitude REAL,
    longitude REAL,
    complaint_count INTEGER DEFAULT 1,
    severity VARCHAR(20) DEFAULT 'Low', -- Low, Medium, High
    pattern_summary TEXT DEFAULT '',
    recommended_actions TEXT DEFAULT '[]',
    last_seen TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS complaints (
    complaint_id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36),
    citizen_name VARCHAR(150) DEFAULT 'Anonymous',
    contact VARCHAR(100) DEFAULT '',
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(50) NOT NULL,
    predicted_class VARCHAR(50) NOT NULL,
    ml_confidence_score REAL DEFAULT 0.85,
    spam_score REAL DEFAULT 0.05,
    spam_status VARCHAR(20) DEFAULT 'Pending', -- Pending, Accepted, Rejected
    status VARCHAR(20) DEFAULT 'Pending', -- Pending, In Progress, Assigned, Resolved, Escalated, Rejected
    priority_level VARCHAR(20) DEFAULT 'Normal', -- Normal, High, Urgent
    latitude REAL,
    longitude REAL,
    address VARCHAR(255) DEFAULT '',
    attachments TEXT DEFAULT '[]',
    language_tag VARCHAR(16) DEFAULT 'en',
    recurrence_flag BOOLEAN DEFAULT FALSE,
    cluster_id VARCHAR(36),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    soft_delete BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (user_id) REFERENCES users(user_id),
    FOREIGN KEY (cluster_id) REFERENCES clusters(cluster_id)
);

CREATE TABLE IF NOT EXISTS forwards (
    forward_id VARCHAR(36) PRIMARY KEY,
    complaint_id VARCHAR(36) NOT NULL,
    recipient_department VARCHAR(100) NOT NULL,
    recipient_officer_id VARCHAR(36) NOT NULL,
    recipient_officer_name VARCHAR(100) NOT NULL,
    remarks TEXT DEFAULT '',
    follow_up_date TIMESTAMP NOT NULL,
    priority_level VARCHAR(20) NOT NULL,
    status VARCHAR(20) DEFAULT 'Pending',
    sla_deadline TIMESTAMP NOT NULL,
    sla_status VARCHAR(20) DEFAULT 'On-Track',
    recurrence_flag BOOLEAN DEFAULT FALSE,
    previous_occurrences_count INTEGER DEFAULT 0,
    cluster_id VARCHAR(36),
    duplicate_similarity_score REAL DEFAULT 0.0,
    ml_confidence_score REAL DEFAULT 0.85,
    forwarded_by VARCHAR(36) NOT NULL,
    undo_token VARCHAR(36),
    undo_expires_at TIMESTAMP,
    is_undone BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (complaint_id) REFERENCES complaints(complaint_id)
);

CREATE TABLE IF NOT EXISTS forward_audit (
    id VARCHAR(36) PRIMARY KEY,
    forward_id VARCHAR(36),
    complaint_id VARCHAR(36) NOT NULL,
    action_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    actor VARCHAR(64) NOT NULL,
    action VARCHAR(50) NOT NULL,
    meta TEXT DEFAULT '{}',
    FOREIGN KEY (forward_id) REFERENCES forwards(forward_id)
);

CREATE TABLE IF NOT EXISTS feedback (
    id VARCHAR(36) PRIMARY KEY,
    complaint_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36),
    citizen_rating INTEGER NOT NULL,
    comments TEXT DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (complaint_id) REFERENCES complaints(complaint_id)
);

CREATE TABLE IF NOT EXISTS volunteer_applications (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36),
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL,
    phone VARCHAR(40) NOT NULL,
    age INTEGER,
    address TEXT NOT NULL,
    interests TEXT DEFAULT '[]',
    availability VARCHAR(50) NOT NULL,
    experience TEXT DEFAULT '',
    motivation TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'Approved',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS volunteer_tasks (
    task_id VARCHAR(36) PRIMARY KEY,
    complaint_id VARCHAR(36),
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(50) NOT NULL,
    priority VARCHAR(20) DEFAULT 'Normal',
    status VARCHAR(20) DEFAULT 'New',
    location_name VARCHAR(200) DEFAULT '',
    distance_km REAL DEFAULT 2.0,
    scheduled_date VARCHAR(80) DEFAULT '',
    volunteers_needed INTEGER DEFAULT 2,
    assigned_user_id VARCHAR(36),
    hours_logged REAL DEFAULT 0.0,
    notes TEXT DEFAULT '[]',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (complaint_id) REFERENCES complaints(complaint_id),
    FOREIGN KEY (assigned_user_id) REFERENCES users(user_id)
);

CREATE TABLE IF NOT EXISTS volunteer_progress_reports (
    id VARCHAR(36) PRIMARY KEY,
    task_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36),
    progress_status VARCHAR(30) NOT NULL,
    hours_spent REAL NOT NULL,
    notes TEXT DEFAULT '',
    attachments TEXT DEFAULT '[]',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (task_id) REFERENCES volunteer_tasks(task_id)
);

CREATE TABLE IF NOT EXISTS volunteer_events (
    event_id VARCHAR(36) PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    event_date VARCHAR(40) NOT NULL,
    time_range VARCHAR(80) NOT NULL,
    location_name VARCHAR(200) NOT NULL,
    category VARCHAR(50) DEFAULT 'Community',
    capacity INTEGER DEFAULT 30,
    registered_count INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS volunteer_event_registrations (
    id VARCHAR(36) PRIMARY KEY,
    event_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (event_id) REFERENCES volunteer_events(event_id)
);

CREATE TABLE IF NOT EXISTS system_settings (
    id VARCHAR(36) PRIMARY KEY,
    portal_name VARCHAR(150) DEFAULT 'Smart Complaint Portal',
    portal_tagline VARCHAR(255) DEFAULT 'AI-Powered Complaints & Prevention System',
    support_email VARCHAR(150) DEFAULT 'support@smartcomplaint.gov',
    support_phone VARCHAR(50) DEFAULT '+1-800-555-0199',
    dark_mode BOOLEAN DEFAULT FALSE,
    email_notifications BOOLEAN DEFAULT TRUE,
    auto_assign_complaints BOOLEAN DEFAULT TRUE,
    normal_sla_hours INTEGER DEFAULT 168,
    high_sla_hours INTEGER DEFAULT 72,
    urgent_sla_hours INTEGER DEFAULT 24,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS generated_reports (
    report_id VARCHAR(36) PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    report_type VARCHAR(80) NOT NULL,
    date_range VARCHAR(40) DEFAULT '30d',
    status VARCHAR(30) DEFAULT 'Generated',
    summary_json TEXT DEFAULT '{}',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
