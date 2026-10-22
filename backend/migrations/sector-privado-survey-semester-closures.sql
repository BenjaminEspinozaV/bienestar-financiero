USE `pulsodb`;

CREATE TABLE IF NOT EXISTS `privatesectorSurveySemesterStates` (
    `semester` VARCHAR(25) NOT NULL,
    `status` ENUM('OPEN', 'CLOSED') NOT NULL DEFAULT 'OPEN',
    `closed_at` TIMESTAMP NULL DEFAULT NULL,
    `closed_by_id` BIGINT UNSIGNED NULL DEFAULT NULL,
    `closed_by_name` VARCHAR(255) NULL DEFAULT NULL,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`semester`)
) ENGINE=InnoDB
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `privatesectorSurveySemesterAudit` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `semester` VARCHAR(25) NOT NULL,
    `action` ENUM('CLOSE', 'REOPEN') NOT NULL,
    `previous_status` ENUM('OPEN', 'CLOSED') NOT NULL,
    `new_status` ENUM('OPEN', 'CLOSED') NOT NULL,
    `admin_user_id` BIGINT UNSIGNED NOT NULL,
    `admin_name` VARCHAR(255) NOT NULL,
    `acted_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `justification` TEXT NULL,
    `survey_count` INT UNSIGNED NOT NULL DEFAULT 0,
    PRIMARY KEY (`id`),
    KEY `idx_ps_survey_semester_audit` (`semester`, `acted_at`)
) ENGINE=InnoDB
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;
