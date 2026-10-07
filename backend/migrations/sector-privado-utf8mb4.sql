-- Sector Privado Exportador: UTF8MB4 + reparación de registros corruptos.
-- Alcance: solo tablas relacionadas con Sector Privado.
-- Antes de ejecutar, revisar los IDs afectados y hacer backup.

USE `pulsodb`;

-- 1) Revisión de registros afectados.
SELECT id, PrivateSector_id, name
FROM macroeconomicexpectations
WHERE PrivateSector_id = 13
ORDER BY id;

SELECT id, PrivateSector_id, name
FROM economicbarrier
WHERE PrivateSector_id = 13
ORDER BY id;

-- 2) Backup de la línea de tiempo afectada.
CREATE TABLE IF NOT EXISTS macroeconomicexpectations_backup_20261007 LIKE macroeconomicexpectations;
INSERT INTO macroeconomicexpectations_backup_20261007
SELECT *
FROM macroeconomicexpectations
WHERE PrivateSector_id = 13;

CREATE TABLE IF NOT EXISTS economicbarrier_backup_20261007 LIKE economicbarrier;
INSERT INTO economicbarrier_backup_20261007
SELECT *
FROM economicbarrier
WHERE PrivateSector_id = 13;

-- 3) Corregir collation/charset del conjunto relevante.
ALTER DATABASE `pulsodb` CHARACTER SET = utf8mb4 COLLATE = utf8mb4_unicode_ci;
ALTER TABLE privatesector CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE macroeconomicexpectations CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE economicbarrier CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE file CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 4) Reparación del dataset actual corrompido (periodo 13).
DELETE FROM macroeconomicexpectations WHERE PrivateSector_id = 13;
DELETE FROM economicbarrier WHERE PrivateSector_id = 13;

INSERT INTO macroeconomicexpectations (name, count, questionNumber, PrivateSector_id) VALUES
('Aumentará significativamente PIB', 15, 1, 13),
('Aumentará levemente PIB', 20, 1, 13),
('Se mantendrá estable PIB', 6, 1, 13),
('Aumentará inflación', 25, 2, 13),
('Se mantendrá estable inflación', 16, 2, 13),
('Disminuirá inflación', 10, 2, 13),
('Depreciación tipo cambio', 18, 3, 13),
('Tipo de cambio estable', 22, 3, 13),
('Apreciación tipo cambio', 5, 3, 13);

INSERT INTO economicbarrier (name, count, PrivateSector_id) VALUES
('Logística y costo de transporte', 25, 13),
('Financiamiento y Tipo de Cambio', 18, 13),
('Certificaciones sanitarias', 12, 13),
('Burocracia y acuerdos comerciales', 10, 13);

-- 5) Validación final del dataset repair.
SELECT id, PrivateSector_id, name
FROM macroeconomicexpectations
WHERE PrivateSector_id = 13
ORDER BY id;

SELECT id, PrivateSector_id, name
FROM economicbarrier
WHERE PrivateSector_id = 13
ORDER BY id;
