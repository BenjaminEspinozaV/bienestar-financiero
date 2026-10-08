-- Sector Privado Exportador: UTF8MB4 + reparación de registros corruptos.
-- Alcance: solo tablas relacionadas con Sector Privado.
-- Migración histórica de ejecución única; no ejecutarla automáticamente.
-- Antes de cualquier ejecución manual, identificar el semestre correcto y hacer backup.

USE `pulsodb`;

-- El semestre debe establecerse solo después de verificarlo. NULL no selecciona filas.
SET @private_sector_repair_semester = NULL;

CREATE TEMPORARY TABLE tmp_private_sector_utf8_target (
    id INT NOT NULL PRIMARY KEY
);

INSERT INTO tmp_private_sector_utf8_target (id)
SELECT id
FROM privatesector
WHERE semester = @private_sector_repair_semester;

-- 1) Revisión de registros afectados.
SELECT id, PrivateSector_id, name
FROM macroeconomicexpectations
WHERE PrivateSector_id IN (
    SELECT id FROM tmp_private_sector_utf8_target
)
ORDER BY id;

SELECT id, PrivateSector_id, name
FROM economicbarrier
WHERE PrivateSector_id IN (
    SELECT id FROM tmp_private_sector_utf8_target
)
ORDER BY id;

-- 2) Backup de la línea de tiempo afectada.
CREATE TABLE IF NOT EXISTS macroeconomicexpectations_backup_20261007 LIKE macroeconomicexpectations;
INSERT INTO macroeconomicexpectations_backup_20261007
SELECT *
FROM macroeconomicexpectations
WHERE PrivateSector_id IN (
    SELECT id FROM tmp_private_sector_utf8_target
);

CREATE TABLE IF NOT EXISTS economicbarrier_backup_20261007 LIKE economicbarrier;
INSERT INTO economicbarrier_backup_20261007
SELECT *
FROM economicbarrier
WHERE PrivateSector_id IN (
    SELECT id FROM tmp_private_sector_utf8_target
);

-- 3) Corregir collation/charset del conjunto relevante.
ALTER DATABASE `pulsodb` CHARACTER SET = utf8mb4 COLLATE = utf8mb4_unicode_ci;
ALTER TABLE privatesector CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE macroeconomicexpectations CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE economicbarrier CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE file CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 4) Reparación del dataset del semestre verificado.
DELETE FROM macroeconomicexpectations
WHERE PrivateSector_id IN (
    SELECT id FROM tmp_private_sector_utf8_target
);
DELETE FROM economicbarrier
WHERE PrivateSector_id IN (
    SELECT id FROM tmp_private_sector_utf8_target
);

INSERT INTO macroeconomicexpectations (name, `count`, questionNumber, PrivateSector_id)
SELECT seed.name, seed.response_count, seed.question_number, target.id
FROM tmp_private_sector_utf8_target target
CROSS JOIN (
    SELECT 'Aumentará significativamente PIB' AS name, 15 AS response_count, 1 AS question_number
    UNION ALL SELECT 'Aumentará levemente PIB', 20, 1
    UNION ALL SELECT 'Se mantendrá estable PIB', 6, 1
    UNION ALL SELECT 'Aumentará inflación', 25, 2
    UNION ALL SELECT 'Se mantendrá estable inflación', 16, 2
    UNION ALL SELECT 'Disminuirá inflación', 10, 2
    UNION ALL SELECT 'Depreciación tipo cambio', 18, 3
    UNION ALL SELECT 'Tipo de cambio estable', 22, 3
    UNION ALL SELECT 'Apreciación tipo cambio', 5, 3
) seed;

INSERT INTO economicbarrier (name, `count`, PrivateSector_id)
SELECT seed.name, seed.response_count, target.id
FROM tmp_private_sector_utf8_target target
CROSS JOIN (
    SELECT 'Logística y costo de transporte' AS name, 25 AS response_count
    UNION ALL SELECT 'Financiamiento y Tipo de Cambio', 18
    UNION ALL SELECT 'Certificaciones sanitarias', 12
    UNION ALL SELECT 'Burocracia y acuerdos comerciales', 10
) seed;

-- 5) Validación final del dataset repair.
SELECT id, PrivateSector_id, name
FROM macroeconomicexpectations
WHERE PrivateSector_id IN (
    SELECT id FROM tmp_private_sector_utf8_target
)
ORDER BY id;

SELECT id, PrivateSector_id, name
FROM economicbarrier
WHERE PrivateSector_id IN (
    SELECT id FROM tmp_private_sector_utf8_target
)
ORDER BY id;

DROP TEMPORARY TABLE tmp_private_sector_utf8_target;
