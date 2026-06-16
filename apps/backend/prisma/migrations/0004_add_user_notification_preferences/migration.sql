CREATE TABLE `user_notification_preferences` (
    `user_notification_preference_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT UNSIGNED NOT NULL,
    `new_task_assigned` BOOLEAN NOT NULL DEFAULT true,
    `task_updates` BOOLEAN NOT NULL DEFAULT true,
    `overdue_alerts` BOOLEAN NOT NULL DEFAULT true,
    `weekly_summary_emails` BOOLEAN NOT NULL DEFAULT false,
    `created_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `uq_user_notification_preferences_user_id`(`user_id`),
    PRIMARY KEY (`user_notification_preference_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `user_notification_preferences`
    ADD CONSTRAINT `user_notification_preferences_user_id_fkey`
    FOREIGN KEY (`user_id`) REFERENCES `users`(`user_id`)
    ON DELETE CASCADE ON UPDATE CASCADE;
