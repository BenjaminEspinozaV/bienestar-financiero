USE `pulsodb`;

CREATE TABLE IF NOT EXISTS `privatesectorSurveyImports` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `semester` VARCHAR(25) NOT NULL,
    `file_name` VARCHAR(255) NOT NULL,
    `file_sha256` CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    `respondent_count` INT UNSIGNED NOT NULL,
    `answer_count` INT UNSIGNED NOT NULL,
    `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_ps_survey_import_semester_name` (`semester`, `file_name`),
    UNIQUE KEY `uq_ps_survey_import_semester_sha256` (`semester`, `file_sha256`)
) ENGINE=InnoDB
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;
