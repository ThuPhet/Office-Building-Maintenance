CREATE TABLE `roles` (
  `role_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `role_code` VARCHAR(30) NOT NULL,
  `role_name` VARCHAR(100) NOT NULL,
  `description` VARCHAR(255) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE INDEX `uq_roles_role_code`(`role_code`),
  PRIMARY KEY (`role_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE = InnoDB;

CREATE TABLE `users` (
  `user_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `role_id` BIGINT UNSIGNED NOT NULL,
  `username` VARCHAR(50) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `full_name` VARCHAR(150) NOT NULL,
  `phone` VARCHAR(20) NULL,
  `account_status` VARCHAR(20) NOT NULL DEFAULT 'Active',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE INDEX `uq_users_username`(`username`),
  UNIQUE INDEX `uq_users_email`(`email`),
  INDEX `idx_users_role_id`(`role_id`),
  CONSTRAINT `chk_users_account_status` CHECK (`account_status` IN ('Active', 'Inactive', 'Locked')),
  PRIMARY KEY (`user_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE = InnoDB;

CREATE TABLE `locations` (
  `location_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `floor_no` SMALLINT NOT NULL,
  `room_code` VARCHAR(30) NOT NULL,
  `room_name` VARCHAR(100) NOT NULL,
  `description` VARCHAR(255) NULL,
  `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE INDEX `uq_locations_floor_room`(`floor_no`, `room_code`),
  PRIMARY KEY (`location_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE = InnoDB;

CREATE TABLE `request_categories` (
  `category_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `category_code` VARCHAR(30) NOT NULL,
  `category_name` VARCHAR(100) NOT NULL,
  `description` VARCHAR(255) NULL,
  `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE INDEX `uq_request_categories_code`(`category_code`),
  PRIMARY KEY (`category_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE = InnoDB;

CREATE TABLE `priority_levels` (
  `priority_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `priority_code` VARCHAR(20) NOT NULL,
  `priority_name` VARCHAR(50) NOT NULL,
  `priority_weight` SMALLINT NOT NULL,
  `default_sla_hours` INT NOT NULL,
  `description` VARCHAR(255) NULL,
  `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE INDEX `uq_priority_levels_code`(`priority_code`),
  CONSTRAINT `chk_priority_levels_weight` CHECK (`priority_weight` >= 0),
  CONSTRAINT `chk_priority_levels_sla` CHECK (`default_sla_hours` >= 0),
  PRIMARY KEY (`priority_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE = InnoDB;

CREATE TABLE `request_statuses` (
  `status_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `status_code` VARCHAR(20) NOT NULL,
  `status_name` VARCHAR(50) NOT NULL,
  `display_order` SMALLINT NOT NULL,
  `is_terminal` BOOLEAN NOT NULL DEFAULT FALSE,
  `description` VARCHAR(255) NULL,
  `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE INDEX `uq_request_statuses_code`(`status_code`),
  UNIQUE INDEX `uq_request_statuses_display_order`(`display_order`),
  CONSTRAINT `chk_request_statuses_display_order` CHECK (`display_order` >= 0),
  PRIMARY KEY (`status_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE = InnoDB;

CREATE TABLE `maintenance_requests` (
  `request_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `requester_id` BIGINT UNSIGNED NOT NULL,
  `location_id` BIGINT UNSIGNED NOT NULL,
  `reported_category_id` BIGINT UNSIGNED NULL,
  `reported_priority_id` BIGINT UNSIGNED NULL,
  `category_id` BIGINT UNSIGNED NULL,
  `priority_id` BIGINT UNSIGNED NULL,
  `current_status_id` BIGINT UNSIGNED NOT NULL,
  `ticket_no` VARCHAR(30) NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `description` TEXT NULL,
  `due_at` TIMESTAMP NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE INDEX `uq_maintenance_requests_ticket_no`(`ticket_no`),
  INDEX `idx_maintenance_requests_requester_id`(`requester_id`),
  INDEX `idx_maintenance_requests_location_id`(`location_id`),
  INDEX `idx_maintenance_requests_current_status_id`(`current_status_id`),
  INDEX `idx_maintenance_requests_due_at`(`due_at`),
  CONSTRAINT `chk_maintenance_requests_due_after_created` CHECK (`due_at` IS NULL OR `due_at` >= `created_at`),
  PRIMARY KEY (`request_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE = InnoDB;

CREATE TABLE `request_assignments` (
  `assignment_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `request_id` BIGINT UNSIGNED NOT NULL,
  `technician_id` BIGINT UNSIGNED NOT NULL,
  `assigned_by_user_id` BIGINT UNSIGNED NOT NULL,
  `unassigned_by_user_id` BIGINT UNSIGNED NULL,
  `assigned_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `assignment_note` TEXT NULL,
  `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
  `unassigned_at` TIMESTAMP NULL,
  `unassignment_reason` TEXT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_request_assignments_request_id`(`request_id`),
  INDEX `idx_request_assignments_technician_id`(`technician_id`),
  INDEX `idx_request_assignments_assigned_by`(`assigned_by_user_id`),
  INDEX `idx_request_assignments_active`(`request_id`, `is_active`),
  CONSTRAINT `chk_request_assignments_unassigned_time` CHECK (`unassigned_at` IS NULL OR `unassigned_at` >= `assigned_at`),
  PRIMARY KEY (`assignment_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE = InnoDB;

CREATE TABLE `work_logs` (
  `work_log_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `assignment_id` BIGINT UNSIGNED NOT NULL,
  `logged_by_user_id` BIGINT UNSIGNED NOT NULL,
  `log_note` TEXT NOT NULL,
  `time_spent_minutes` INT NOT NULL DEFAULT 0,
  `logged_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_work_logs_assignment_id`(`assignment_id`),
  INDEX `idx_work_logs_logged_by`(`logged_by_user_id`),
  CONSTRAINT `chk_work_logs_time_spent` CHECK (`time_spent_minutes` >= 0),
  PRIMARY KEY (`work_log_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE = InnoDB;

CREATE TABLE `status_history` (
  `status_history_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `request_id` BIGINT UNSIGNED NOT NULL,
  `from_status_id` BIGINT UNSIGNED NULL,
  `to_status_id` BIGINT UNSIGNED NOT NULL,
  `changed_by_user_id` BIGINT UNSIGNED NOT NULL,
  `note` TEXT NULL,
  `changed_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_status_history_request_id`(`request_id`),
  INDEX `idx_status_history_to_status`(`to_status_id`),
  INDEX `idx_status_history_changed_by`(`changed_by_user_id`),
  PRIMARY KEY (`status_history_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE = InnoDB;

CREATE TABLE `request_comments` (
  `comment_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `request_id` BIGINT UNSIGNED NOT NULL,
  `author_user_id` BIGINT UNSIGNED NOT NULL,
  `parent_comment_id` BIGINT UNSIGNED NULL,
  `content` TEXT NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `is_edited` BOOLEAN NOT NULL DEFAULT FALSE,
  INDEX `idx_request_comments_request_id`(`request_id`),
  INDEX `idx_request_comments_author_id`(`author_user_id`),
  INDEX `idx_request_comments_parent_id`(`parent_comment_id`),
  PRIMARY KEY (`comment_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE = InnoDB;

CREATE TABLE `request_attachments` (
  `attachment_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `request_id` BIGINT UNSIGNED NOT NULL,
  `uploaded_by_user_id` BIGINT UNSIGNED NOT NULL,
  `attachment_type` VARCHAR(30) NULL,
  `original_file_name` VARCHAR(255) NULL,
  `stored_file_path` VARCHAR(500) NULL,
  `mime_type` VARCHAR(100) NULL,
  `file_size_bytes` BIGINT UNSIGNED NULL,
  `uploaded_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_request_attachments_request_id`(`request_id`),
  INDEX `idx_request_attachments_uploaded_by`(`uploaded_by_user_id`),
  PRIMARY KEY (`attachment_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE = InnoDB;

CREATE TABLE `notifications` (
  `notification_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `recipient_user_id` BIGINT UNSIGNED NOT NULL,
  `request_id` BIGINT UNSIGNED NULL,
  `notification_type` VARCHAR(30) NULL,
  `title` VARCHAR(150) NULL,
  `message` TEXT NULL,
  `is_read` BOOLEAN NOT NULL DEFAULT FALSE,
  `read_at` TIMESTAMP NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_notifications_recipient`(`recipient_user_id`),
  INDEX `idx_notifications_request_id`(`request_id`),
  INDEX `idx_notifications_is_read`(`is_read`),
  CONSTRAINT `chk_notifications_read_time` CHECK (`read_at` IS NULL OR `read_at` >= `created_at`),
  PRIMARY KEY (`notification_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE = InnoDB;

ALTER TABLE `users`
  ADD CONSTRAINT `fk_users_role`
    FOREIGN KEY (`role_id`) REFERENCES `roles`(`role_id`)
    ON UPDATE CASCADE;

ALTER TABLE `maintenance_requests`
  ADD CONSTRAINT `fk_maintenance_requests_requester`
    FOREIGN KEY (`requester_id`) REFERENCES `users`(`user_id`)
    ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_maintenance_requests_location`
    FOREIGN KEY (`location_id`) REFERENCES `locations`(`location_id`)
    ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_maintenance_requests_reported_category`
    FOREIGN KEY (`reported_category_id`) REFERENCES `request_categories`(`category_id`)
    ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_maintenance_requests_reported_priority`
    FOREIGN KEY (`reported_priority_id`) REFERENCES `priority_levels`(`priority_id`)
    ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_maintenance_requests_category`
    FOREIGN KEY (`category_id`) REFERENCES `request_categories`(`category_id`)
    ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_maintenance_requests_priority`
    FOREIGN KEY (`priority_id`) REFERENCES `priority_levels`(`priority_id`)
    ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_maintenance_requests_status`
    FOREIGN KEY (`current_status_id`) REFERENCES `request_statuses`(`status_id`)
    ON UPDATE CASCADE;

ALTER TABLE `request_assignments`
  ADD CONSTRAINT `fk_request_assignments_request`
    FOREIGN KEY (`request_id`) REFERENCES `maintenance_requests`(`request_id`)
    ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_request_assignments_technician`
    FOREIGN KEY (`technician_id`) REFERENCES `users`(`user_id`)
    ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_request_assignments_assigned_by`
    FOREIGN KEY (`assigned_by_user_id`) REFERENCES `users`(`user_id`)
    ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_request_assignments_unassigned_by`
    FOREIGN KEY (`unassigned_by_user_id`) REFERENCES `users`(`user_id`)
    ON UPDATE CASCADE;

ALTER TABLE `work_logs`
  ADD CONSTRAINT `fk_work_logs_assignment`
    FOREIGN KEY (`assignment_id`) REFERENCES `request_assignments`(`assignment_id`)
    ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_work_logs_logged_by`
    FOREIGN KEY (`logged_by_user_id`) REFERENCES `users`(`user_id`)
    ON UPDATE CASCADE;

ALTER TABLE `status_history`
  ADD CONSTRAINT `fk_status_history_request`
    FOREIGN KEY (`request_id`) REFERENCES `maintenance_requests`(`request_id`)
    ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_status_history_from_status`
    FOREIGN KEY (`from_status_id`) REFERENCES `request_statuses`(`status_id`)
    ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_status_history_to_status`
    FOREIGN KEY (`to_status_id`) REFERENCES `request_statuses`(`status_id`)
    ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_status_history_changed_by`
    FOREIGN KEY (`changed_by_user_id`) REFERENCES `users`(`user_id`)
    ON UPDATE CASCADE;

ALTER TABLE `request_comments`
  ADD CONSTRAINT `fk_request_comments_request`
    FOREIGN KEY (`request_id`) REFERENCES `maintenance_requests`(`request_id`)
    ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_request_comments_author`
    FOREIGN KEY (`author_user_id`) REFERENCES `users`(`user_id`)
    ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_request_comments_parent`
    FOREIGN KEY (`parent_comment_id`) REFERENCES `request_comments`(`comment_id`)
    ON UPDATE CASCADE;

ALTER TABLE `request_attachments`
  ADD CONSTRAINT `fk_request_attachments_request`
    FOREIGN KEY (`request_id`) REFERENCES `maintenance_requests`(`request_id`)
    ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_request_attachments_uploaded_by`
    FOREIGN KEY (`uploaded_by_user_id`) REFERENCES `users`(`user_id`)
    ON UPDATE CASCADE;

ALTER TABLE `notifications`
  ADD CONSTRAINT `fk_notifications_recipient`
    FOREIGN KEY (`recipient_user_id`) REFERENCES `users`(`user_id`)
    ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_notifications_request`
    FOREIGN KEY (`request_id`) REFERENCES `maintenance_requests`(`request_id`)
    ON UPDATE CASCADE;
