-- Consolida las cargas existentes por semestre y evita crear semestres duplicados.
-- Migración histórica de ejecución única; no ejecutarla automáticamente.
-- Crear primero un respaldo de las tablas involucradas.

USE `pulsodb`;

CREATE TABLE IF NOT EXISTS privatesector_semester_merge_backup_20261007 LIKE privatesector;
INSERT IGNORE INTO privatesector_semester_merge_backup_20261007
SELECT * FROM privatesector;

CREATE TABLE IF NOT EXISTS macroeconomicexpectations_semester_merge_backup_20261007 LIKE macroeconomicexpectations;
INSERT IGNORE INTO macroeconomicexpectations_semester_merge_backup_20261007
SELECT * FROM macroeconomicexpectations;

CREATE TABLE IF NOT EXISTS economicbarrier_semester_merge_backup_20261007 LIKE economicbarrier;
INSERT IGNORE INTO economicbarrier_semester_merge_backup_20261007
SELECT * FROM economicbarrier;

UPDATE privatesector
SET semester = UPPER(REGEXP_REPLACE(TRIM(semester), '[[:space:]]+', ' '));

ALTER TABLE privatesector
    MODIFY companyCount INT NOT NULL,
    MODIFY positiveCount INT NOT NULL;

ALTER TABLE macroeconomicexpectations
    MODIFY `count` INT NOT NULL;

ALTER TABLE economicbarrier
    MODIFY `count` INT NOT NULL;

CREATE TEMPORARY TABLE tmp_private_sector_macro_merge (
    PrivateSector_id INT NOT NULL,
    name VARCHAR(100) COLLATE utf8mb4_unicode_ci NOT NULL,
    `count` INT NOT NULL,
    questionNumber TINYINT NOT NULL,
    PRIMARY KEY (PrivateSector_id, questionNumber, name)
);

INSERT INTO tmp_private_sector_macro_merge
    (PrivateSector_id, name, `count`, questionNumber)
SELECT duplicates.canonical_id, m.name, SUM(m.`count`), m.questionNumber
FROM privatesector p
JOIN macroeconomicexpectations m ON m.PrivateSector_id = p.id
JOIN (
    SELECT semester, MIN(id) AS canonical_id
    FROM privatesector
    GROUP BY semester
    HAVING COUNT(*) > 1
) duplicates ON duplicates.semester = p.semester
GROUP BY duplicates.canonical_id, m.questionNumber, m.name;

CREATE TEMPORARY TABLE tmp_private_sector_barrier_merge (
    PrivateSector_id INT NOT NULL,
    name VARCHAR(150) COLLATE utf8mb4_unicode_ci NOT NULL,
    `count` INT NOT NULL,
    PRIMARY KEY (PrivateSector_id, name)
);

INSERT INTO tmp_private_sector_barrier_merge
    (PrivateSector_id, name, `count`)
SELECT duplicates.canonical_id, b.name, SUM(b.`count`)
FROM privatesector p
JOIN economicbarrier b ON b.PrivateSector_id = p.id
JOIN (
    SELECT semester, MIN(id) AS canonical_id
    FROM privatesector
    GROUP BY semester
    HAVING COUNT(*) > 1
) duplicates ON duplicates.semester = p.semester
GROUP BY duplicates.canonical_id, b.name;

START TRANSACTION;

UPDATE privatesector canonical
JOIN (
    SELECT
        semester,
        MIN(id) AS canonical_id,
        MAX(id) AS latest_id,
        SUM(companyCount) AS merged_company_count,
        SUM(positiveCount) AS merged_positive_count,
        SUM(ICE * companyCount) / NULLIF(SUM(companyCount), 0) AS merged_ice,
        MAX(uploadDate) AS latest_upload
    FROM privatesector
    GROUP BY semester
    HAVING COUNT(*) > 1
) merged ON merged.canonical_id = canonical.id
JOIN privatesector latest ON latest.id = merged.latest_id
SET
    canonical.companyCount = merged.merged_company_count,
    canonical.positiveCount = merged.merged_positive_count,
    canonical.ICE = COALESCE(merged.merged_ice, canonical.ICE),
    canonical.uploadDate = merged.latest_upload,
    canonical.uploadBy = latest.uploadBy,
    canonical.file_id = latest.file_id;

DELETE macro
FROM macroeconomicexpectations macro
JOIN privatesector p ON p.id = macro.PrivateSector_id
JOIN (
    SELECT semester
    FROM privatesector
    GROUP BY semester
    HAVING COUNT(*) > 1
) duplicates ON duplicates.semester = p.semester;

INSERT INTO macroeconomicexpectations
    (PrivateSector_id, name, `count`, questionNumber)
SELECT PrivateSector_id, name, `count`, questionNumber
FROM tmp_private_sector_macro_merge;

DELETE barrier
FROM economicbarrier barrier
JOIN privatesector p ON p.id = barrier.PrivateSector_id
JOIN (
    SELECT semester
    FROM privatesector
    GROUP BY semester
    HAVING COUNT(*) > 1
) duplicates ON duplicates.semester = p.semester;

INSERT INTO economicbarrier (PrivateSector_id, name, `count`)
SELECT PrivateSector_id, name, `count`
FROM tmp_private_sector_barrier_merge;

DELETE duplicate
FROM privatesector duplicate
JOIN (
    SELECT semester, MIN(id) AS canonical_id
    FROM privatesector
    GROUP BY semester
    HAVING COUNT(*) > 1
) merged ON merged.semester = duplicate.semester
WHERE duplicate.id <> merged.canonical_id;

COMMIT;

DROP TEMPORARY TABLE tmp_private_sector_macro_merge;
DROP TEMPORARY TABLE tmp_private_sector_barrier_merge;

ALTER TABLE privatesector
    ADD CONSTRAINT uq_privatesector_semester UNIQUE (semester);

ALTER TABLE macroeconomicexpectations
    ADD CONSTRAINT uq_macro_private_question_name
        UNIQUE (PrivateSector_id, questionNumber, name);

ALTER TABLE economicbarrier
    ADD CONSTRAINT uq_barrier_private_name
        UNIQUE (PrivateSector_id, name);
