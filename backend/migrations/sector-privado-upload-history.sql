USE `pulsodb`;

CREATE TABLE IF NOT EXISTS privatesectoruploadhistory (
    id INT NOT NULL AUTO_INCREMENT,
    PrivateSector_id INT NOT NULL,
    semester VARCHAR(25) COLLATE utf8mb4_unicode_ci NOT NULL,
    fileName VARCHAR(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
    fileURL VARCHAR(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
    uploadedBy INT NOT NULL,
    uploadedDate DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    mode ENUM('replace', 'append', 'legacy') NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'OK',
    details TEXT COLLATE utf8mb4_unicode_ci,
    PRIMARY KEY (id),
    KEY idx_private_sector_history_period (PrivateSector_id, uploadedDate),
    KEY idx_private_sector_history_user (uploadedBy),
    CONSTRAINT fk_private_sector_history_period
        FOREIGN KEY (PrivateSector_id) REFERENCES privatesector (id),
    CONSTRAINT fk_private_sector_history_user
        FOREIGN KEY (uploadedBy) REFERENCES users (id)
) ENGINE=InnoDB
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

INSERT INTO privatesectoruploadhistory
    (PrivateSector_id, semester, fileName, fileURL, uploadedBy, uploadedDate, mode, status, details)
SELECT
    period.id,
    period.semester,
    uploadedFile.name,
    uploadedFile.URL,
    period.uploadBy,
    period.uploadDate,
    'legacy',
    'OK',
    'Carga histórica anterior al registro de modo y detalles.'
FROM privatesector period
LEFT JOIN file uploadedFile ON uploadedFile.id = period.file_id
WHERE NOT EXISTS (
    SELECT 1
    FROM privatesectoruploadhistory history
    WHERE history.PrivateSector_id = period.id
);

INSERT INTO privatesectoruploadhistory
    (PrivateSector_id, semester, fileName, fileURL, uploadedBy, uploadedDate, mode, status, details)
SELECT
    canonical.id,
    oldPeriod.semester,
    uploadedFile.name,
    uploadedFile.URL,
    oldPeriod.uploadBy,
    oldPeriod.uploadDate,
    'legacy',
    'OK',
    'Carga histórica consolidada; el modo original no estaba registrado.'
FROM privatesector_semester_merge_backup_20261007 oldPeriod
JOIN privatesector canonical ON canonical.semester = oldPeriod.semester
LEFT JOIN file uploadedFile ON uploadedFile.id = oldPeriod.file_id
WHERE NOT EXISTS (
    SELECT 1
    FROM privatesectoruploadhistory history
    WHERE history.PrivateSector_id = canonical.id
      AND history.uploadedDate = oldPeriod.uploadDate
      AND history.fileName <=> uploadedFile.name
);
