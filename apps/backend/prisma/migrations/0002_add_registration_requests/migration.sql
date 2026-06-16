CREATE TABLE `registration_requests` (
  `registration_request_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(150) NOT NULL,
  `username` VARCHAR(64) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `phone` VARCHAR(32) NULL,
  `department` VARCHAR(100) NULL,
  `requested_role_code` VARCHAR(32) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'PendingApproval',
  `rejection_reason` TEXT NULL,
  `reviewed_by_user_id` BIGINT UNSIGNED NULL,
  `reviewed_at` TIMESTAMP NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_registration_requests_status`(`status`),
  INDEX `idx_registration_requests_username`(`username`),
  INDEX `idx_registration_requests_email`(`email`),
  INDEX `idx_registration_requests_reviewed_by`(`reviewed_by_user_id`),
  CONSTRAINT `chk_registration_requests_requested_role`
    CHECK (`requested_role_code` IN ('EMPLOYEE', 'TECHNICIAN')),
  CONSTRAINT `chk_registration_requests_status`
    CHECK (`status` IN ('PendingApproval', 'Approved', 'Rejected')),
  PRIMARY KEY (`registration_request_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE = InnoDB;

ALTER TABLE `registration_requests`
  ADD CONSTRAINT `fk_registration_requests_reviewed_by`
    FOREIGN KEY (`reviewed_by_user_id`) REFERENCES `users`(`user_id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE;
