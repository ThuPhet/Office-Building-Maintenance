ALTER TABLE `user_notification_preferences`
  ADD COLUMN `new_maintenance_requests` BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN `task_assigned` BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN `task_completion` BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN `system_announcements` BOOLEAN NOT NULL DEFAULT true;

CREATE TABLE `system_configurations` (
  `system_configuration_id` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `default_priority_code` VARCHAR(20) NOT NULL DEFAULT 'MED',
  `technician_workload_limit` SMALLINT NOT NULL DEFAULT 5,
  `created_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
  `updated_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

  PRIMARY KEY (`system_configuration_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO `system_configurations` (
  `system_configuration_id`,
  `default_priority_code`,
  `technician_workload_limit`
) VALUES (1, 'MED', 5)
ON DUPLICATE KEY UPDATE
  `default_priority_code` = VALUES(`default_priority_code`),
  `technician_workload_limit` = VALUES(`technician_workload_limit`);

CREATE TABLE `user_ui_preferences` (
  `user_ui_preference_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `theme_mode` VARCHAR(32) NOT NULL DEFAULT 'SYSTEM_LIGHT',
  `language` VARCHAR(16) NOT NULL DEFAULT 'en-US',
  `time_zone` VARCHAR(64) NOT NULL DEFAULT 'Asia/Saigon',
  `created_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
  `updated_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

  UNIQUE INDEX `uq_user_ui_preferences_user_id`(`user_id`),
  PRIMARY KEY (`user_ui_preference_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `user_ui_preferences`
  ADD CONSTRAINT `user_ui_preferences_user_id_fkey`
  FOREIGN KEY (`user_id`) REFERENCES `users`(`user_id`)
  ON DELETE CASCADE ON UPDATE CASCADE;
