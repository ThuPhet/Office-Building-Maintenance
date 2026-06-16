CREATE DATABASE IF NOT EXISTS Data_Modeling;
USE Data_Modeling;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS has_work_tags;
DROP TABLE IF EXISTS work_tags;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS request_attachments;
DROP TABLE IF EXISTS request_comments;
DROP TABLE IF EXISTS status_history;
DROP TABLE IF EXISTS work_logs;
DROP TABLE IF EXISTS request_assignments;
DROP TABLE IF EXISTS request_statuses_legacy;
DROP TABLE IF EXISTS maintenance_requests;
DROP TABLE IF EXISTS request_statuses;
DROP TABLE IF EXISTS priority_levels;
DROP TABLE IF EXISTS request_categories;
DROP TABLE IF EXISTS locations;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS roles;

CREATE TABLE roles (
    role_id BIGINT UNSIGNED NOT NULL,
    role_code VARCHAR(30) NOT NULL,
    role_name VARCHAR(100) NOT NULL,
    description VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (role_id),
    UNIQUE KEY uq_roles_role_code (role_code)
) ENGINE=InnoDB;

CREATE TABLE users (
    user_id BIGINT UNSIGNED NOT NULL,
    role_id BIGINT UNSIGNED NOT NULL,
    username VARCHAR(50) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    phone VARCHAR(20),
    account_status VARCHAR(20) NOT NULL DEFAULT 'Active',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id),
    UNIQUE KEY uq_users_username (username),
    UNIQUE KEY uq_users_email (email),
    KEY idx_users_role_id (role_id),
    CONSTRAINT fk_users_role
        FOREIGN KEY (role_id) REFERENCES roles (role_id)
        ON UPDATE CASCADE,
    CONSTRAINT chk_users_account_status
        CHECK (account_status IN ('Active', 'Inactive', 'Locked'))
) ENGINE=InnoDB;

CREATE TABLE locations (
    location_id BIGINT UNSIGNED NOT NULL,
    floor_no SMALLINT NOT NULL,
    room_code VARCHAR(30) NOT NULL,
    room_name VARCHAR(100) NOT NULL,
    description VARCHAR(255),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (location_id),
    UNIQUE KEY uq_locations_floor_room (floor_no, room_code)
) ENGINE=InnoDB;

CREATE TABLE request_categories (
    category_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    category_code VARCHAR(30) NOT NULL,
    category_name VARCHAR(100) NOT NULL,
    description VARCHAR(255),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (category_id),
    UNIQUE KEY uq_request_categories_code (category_code)
) ENGINE=InnoDB;

CREATE TABLE priority_levels (
    priority_id BIGINT UNSIGNED NOT NULL,
    priority_code VARCHAR(20) NOT NULL,
    priority_name VARCHAR(50) NOT NULL,
    priority_weight SMALLINT NOT NULL,
    default_sla_hours INT NOT NULL,
    description VARCHAR(255),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (priority_id),
    UNIQUE KEY uq_priority_levels_code (priority_code),
    CONSTRAINT chk_priority_levels_weight CHECK (priority_weight >= 0),
    CONSTRAINT chk_priority_levels_sla CHECK (default_sla_hours >= 0)
) ENGINE=InnoDB;

CREATE TABLE request_statuses (
    status_id BIGINT UNSIGNED NOT NULL,
    status_code VARCHAR(20) NOT NULL,
    status_name VARCHAR(50) NOT NULL,
    display_order SMALLINT NOT NULL,
    is_terminal BOOLEAN NOT NULL DEFAULT FALSE,
    description VARCHAR(255),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (status_id),
    UNIQUE KEY uq_request_statuses_code (status_code),
    UNIQUE KEY uq_request_statuses_display_order (display_order),
    CONSTRAINT chk_request_statuses_display_order CHECK (display_order >= 0)
) ENGINE=InnoDB;

CREATE TABLE maintenance_requests (
    request_id BIGINT UNSIGNED NOT NULL,
    requester_id BIGINT UNSIGNED NOT NULL,
    location_id BIGINT UNSIGNED NOT NULL,
    reported_category_id BIGINT UNSIGNED,
    reported_priority_id BIGINT UNSIGNED,
    category_id BIGINT UNSIGNED,
    priority_id BIGINT UNSIGNED,
    current_status_id BIGINT UNSIGNED NOT NULL,
    ticket_no VARCHAR(30) NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    due_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (request_id),
    UNIQUE KEY uq_maintenance_requests_ticket_no (ticket_no),
    KEY idx_maintenance_requests_requester_id (requester_id),
    KEY idx_maintenance_requests_location_id (location_id),
    KEY idx_maintenance_requests_current_status_id (current_status_id),
    KEY idx_maintenance_requests_due_at (due_at),
    CONSTRAINT fk_maintenance_requests_requester
        FOREIGN KEY (requester_id) REFERENCES users (user_id)
        ON UPDATE CASCADE,
    CONSTRAINT fk_maintenance_requests_location
        FOREIGN KEY (location_id) REFERENCES locations (location_id)
        ON UPDATE CASCADE,
    CONSTRAINT fk_maintenance_requests_reported_category
        FOREIGN KEY (reported_category_id) REFERENCES request_categories (category_id)
        ON UPDATE CASCADE,
    CONSTRAINT fk_maintenance_requests_reported_priority
        FOREIGN KEY (reported_priority_id) REFERENCES priority_levels (priority_id)
        ON UPDATE CASCADE,
    CONSTRAINT fk_maintenance_requests_category
        FOREIGN KEY (category_id) REFERENCES request_categories (category_id)
        ON UPDATE CASCADE,
    CONSTRAINT fk_maintenance_requests_priority
        FOREIGN KEY (priority_id) REFERENCES priority_levels (priority_id)
        ON UPDATE CASCADE,
    CONSTRAINT fk_maintenance_requests_status
        FOREIGN KEY (current_status_id) REFERENCES request_statuses (status_id)
        ON UPDATE CASCADE,
    CONSTRAINT chk_maintenance_requests_due_after_created
        CHECK (due_at IS NULL OR due_at >= created_at)
) ENGINE=InnoDB;

CREATE TABLE request_assignments (
    assignment_id BIGINT UNSIGNED NOT NULL,
    request_id BIGINT UNSIGNED NOT NULL,
    technician_id BIGINT UNSIGNED NOT NULL,
    assigned_by_user_id BIGINT UNSIGNED NOT NULL,
    unassigned_by_user_id BIGINT UNSIGNED,
    assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    assignment_note TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    unassigned_at TIMESTAMP NULL,
    unassignment_reason TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (assignment_id),
    KEY idx_request_assignments_request_id (request_id),
    KEY idx_request_assignments_technician_id (technician_id),
    KEY idx_request_assignments_assigned_by (assigned_by_user_id),
    KEY idx_request_assignments_active (request_id, is_active),
    CONSTRAINT fk_request_assignments_request
        FOREIGN KEY (request_id) REFERENCES maintenance_requests (request_id)
        ON UPDATE CASCADE,
    CONSTRAINT fk_request_assignments_technician
        FOREIGN KEY (technician_id) REFERENCES users (user_id)
        ON UPDATE CASCADE,
    CONSTRAINT fk_request_assignments_assigned_by
        FOREIGN KEY (assigned_by_user_id) REFERENCES users (user_id)
        ON UPDATE CASCADE,
    CONSTRAINT fk_request_assignments_unassigned_by
        FOREIGN KEY (unassigned_by_user_id) REFERENCES users (user_id)
        ON UPDATE CASCADE,
    CONSTRAINT chk_request_assignments_unassigned_time
        CHECK (unassigned_at IS NULL OR unassigned_at >= assigned_at)
) ENGINE=InnoDB;

CREATE TABLE work_logs (
    work_log_id BIGINT UNSIGNED NOT NULL,
    assignment_id BIGINT UNSIGNED NOT NULL,
    logged_by_user_id BIGINT UNSIGNED NOT NULL,
    log_note TEXT NOT NULL,
    time_spent_minutes INT NOT NULL DEFAULT 0,
    logged_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (work_log_id),
    KEY idx_work_logs_assignment_id (assignment_id),
    KEY idx_work_logs_logged_by (logged_by_user_id),
    CONSTRAINT fk_work_logs_assignment
        FOREIGN KEY (assignment_id) REFERENCES request_assignments (assignment_id)
        ON UPDATE CASCADE,
    CONSTRAINT fk_work_logs_logged_by
        FOREIGN KEY (logged_by_user_id) REFERENCES users (user_id)
        ON UPDATE CASCADE,
    CONSTRAINT chk_work_logs_time_spent CHECK (time_spent_minutes >= 0)
) ENGINE=InnoDB;

CREATE TABLE status_history (
    status_history_id BIGINT UNSIGNED NOT NULL,
    request_id BIGINT UNSIGNED NOT NULL,
    from_status_id BIGINT UNSIGNED,
    to_status_id BIGINT UNSIGNED NOT NULL,
    changed_by_user_id BIGINT UNSIGNED NOT NULL,
    note TEXT,
    changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (status_history_id),
    KEY idx_status_history_request_id (request_id),
    KEY idx_status_history_to_status (to_status_id),
    KEY idx_status_history_changed_by (changed_by_user_id),
    CONSTRAINT fk_status_history_request
        FOREIGN KEY (request_id) REFERENCES maintenance_requests (request_id)
        ON UPDATE CASCADE,
    CONSTRAINT fk_status_history_from_status
        FOREIGN KEY (from_status_id) REFERENCES request_statuses (status_id)
        ON UPDATE CASCADE,
    CONSTRAINT fk_status_history_to_status
        FOREIGN KEY (to_status_id) REFERENCES request_statuses (status_id)
        ON UPDATE CASCADE,
    CONSTRAINT fk_status_history_changed_by
        FOREIGN KEY (changed_by_user_id) REFERENCES users (user_id)
        ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE request_comments (
    comment_id BIGINT UNSIGNED NOT NULL,
    request_id BIGINT UNSIGNED NOT NULL,
    author_user_id BIGINT UNSIGNED NOT NULL,
    parent_comment_id BIGINT UNSIGNED,
    content TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    is_edited BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (comment_id),
    KEY idx_request_comments_request_id (request_id),
    KEY idx_request_comments_author_id (author_user_id),
    KEY idx_request_comments_parent_id (parent_comment_id),
    CONSTRAINT fk_request_comments_request
        FOREIGN KEY (request_id) REFERENCES maintenance_requests (request_id)
        ON UPDATE CASCADE,
    CONSTRAINT fk_request_comments_author
        FOREIGN KEY (author_user_id) REFERENCES users (user_id)
        ON UPDATE CASCADE,
    CONSTRAINT fk_request_comments_parent
        FOREIGN KEY (parent_comment_id) REFERENCES request_comments (comment_id)
        ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE request_attachments (
    attachment_id BIGINT UNSIGNED NOT NULL,
    request_id BIGINT UNSIGNED NOT NULL,
    uploaded_by_user_id BIGINT UNSIGNED NOT NULL,
    attachment_type VARCHAR(30),
    original_file_name VARCHAR(255),
    stored_file_path VARCHAR(500),
    mime_type VARCHAR(100),
    file_size_bytes BIGINT UNSIGNED,
    uploaded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (attachment_id),
    KEY idx_request_attachments_request_id (request_id),
    KEY idx_request_attachments_uploaded_by (uploaded_by_user_id),
    CONSTRAINT fk_request_attachments_request
        FOREIGN KEY (request_id) REFERENCES maintenance_requests (request_id)
        ON UPDATE CASCADE,
    CONSTRAINT fk_request_attachments_uploaded_by
        FOREIGN KEY (uploaded_by_user_id) REFERENCES users (user_id)
        ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE notifications (
    notification_id BIGINT UNSIGNED NOT NULL,
    recipient_user_id BIGINT UNSIGNED NOT NULL,
    request_id BIGINT UNSIGNED,
    notification_type VARCHAR(30),
    title VARCHAR(150),
    message TEXT,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    read_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (notification_id),
    KEY idx_notifications_recipient (recipient_user_id),
    KEY idx_notifications_request_id (request_id),
    KEY idx_notifications_is_read (is_read),
    CONSTRAINT fk_notifications_recipient
        FOREIGN KEY (recipient_user_id) REFERENCES users (user_id)
        ON UPDATE CASCADE,
    CONSTRAINT fk_notifications_request
        FOREIGN KEY (request_id) REFERENCES maintenance_requests (request_id)
        ON UPDATE CASCADE,
    CONSTRAINT chk_notifications_read_time
        CHECK (read_at IS NULL OR read_at >= created_at)
) ENGINE=InnoDB;

CREATE TABLE work_tags (
    tag_id BIGINT UNSIGNED NOT NULL,
    tag_name VARCHAR(100) NOT NULL,
    description VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tag_id),
    UNIQUE KEY uq_work_tags_name (tag_name)
) ENGINE=InnoDB;

CREATE TABLE has_work_tags (
    id BIGINT UNSIGNED NOT NULL,
    work_log_id BIGINT UNSIGNED NOT NULL,
    tag_id BIGINT UNSIGNED NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_has_work_tags_pair (work_log_id, tag_id),
    KEY idx_has_work_tags_tag_id (tag_id),
    CONSTRAINT fk_has_work_tags_work_log
        FOREIGN KEY (work_log_id) REFERENCES work_logs (work_log_id)
        ON UPDATE CASCADE,
    CONSTRAINT fk_has_work_tags_tag
        FOREIGN KEY (tag_id) REFERENCES work_tags (tag_id)
        ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE request_statuses_legacy (
    status_id BIGINT UNSIGNED NOT NULL,
    request_id BIGINT UNSIGNED NOT NULL,
    status_name VARCHAR(50) NOT NULL,
    description LONGTEXT,
    disclaimer LONGTEXT,
    is_summary BOOLEAN,
    is_disabled BOOLEAN,
    is_active BOOLEAN,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (status_id),
    KEY idx_request_statuses_legacy_request_id (request_id),
    CONSTRAINT fk_request_statuses_legacy_request
        FOREIGN KEY (request_id) REFERENCES maintenance_requests (request_id)
        ON UPDATE CASCADE
) ENGINE=InnoDB;

SET FOREIGN_KEY_CHECKS = 1;
