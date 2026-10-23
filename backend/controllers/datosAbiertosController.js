const db = require("../config/db");
const {
    createSurveyCsv,
    getOfficialSurveyCsvDefinition
} = require("../services/privateSectorSurveyCsv");

const datasetDefinitions = {
    "sector-privado": {
        etiqueta: "SECTOR PRIVADO",
        nombre: "Sector Privado Exportador",
        titulo: "Índice de Confianza Empresarial",
        descripcion: "Datos semestrales consolidados del sector privado exportador.",
        archivo: "sector_privado",
        columnas: [
            { key: "semester", label: "Semestre" },
            { key: "companyCount", label: "Empresas", numeric: true },
            { key: "ICE", label: "ICE", numeric: true },
            { key: "positiveCount", label: "Respuestas positivas", numeric: true },
            { key: "investmentPercentage", label: "Propensión (%)", numeric: true }
        ]
    },
    expectativas: {
        etiqueta: "EXPECTATIVAS",
        nombre: "Expectativas Macroeconómicas",
        descripcion: "Distribución de expectativas macroeconómicas del sector privado exportador.",
        archivo: "expectativas_macro",
        columnas: [
            { key: "semester", label: "Semestre" },
            { key: "name", label: "Respuesta" },
            { key: "count", label: "Cantidad", numeric: true },
            { key: "questionNumber", label: "Pregunta", numeric: true }
        ]
    },
    barreras: {
        etiqueta: "BARRERAS",
        nombre: "Barreras al Comercio",
        descripcion: "Barreras percibidas para exportar en el semestre seleccionado.",
        archivo: "barreras_comercio",
        columnas: [
            { key: "semester", label: "Semestre" },
            { key: "name", label: "Barrera" },
            { key: "count", label: "Cantidad", numeric: true }
        ]
    }
};

async function getPeriods() {
    const [rows] = await db.query(`
        SELECT
            period.id,
            period.semester
        FROM privatesector period
        INNER JOIN (
            SELECT semester, MIN(id) AS id
            FROM privatesector
            GROUP BY semester
        ) canonical ON canonical.id = period.id
        ORDER BY
            CAST(SUBSTRING(period.semester, 4) AS UNSIGNED) DESC,
            CAST(SUBSTRING(period.semester, 2, 1) AS UNSIGNED) DESC
    `);

    return rows;
}

async function getPrivateSectorBySemester(semester) {
    const [rows] = await db.query(`
        SELECT id, semester
        FROM privatesector
        WHERE semester = ?
        ORDER BY id ASC
        LIMIT 1
    `, [semester]);

    return rows[0] || null;
}

async function getDatasetRows(tipo, privateSectorId) {
    if (tipo === "sector-privado") {
        const [rows] = await db.query(`
            SELECT semester, companyCount, ICE, positiveCount, uploadDate
            FROM privatesector
            WHERE id = ?
        `, [privateSectorId]);

        return rows;
    }

    if (tipo === "expectativas") {
        const [rows] = await db.query(`
            SELECT name, \`count\` AS count, questionNumber
            FROM macroeconomicexpectations
            WHERE PrivateSector_id = ?
            ORDER BY questionNumber ASC, \`count\` DESC, id ASC
        `, [privateSectorId]);

        return rows;
    }

    const [rows] = await db.query(`
        SELECT name, \`count\` AS count
        FROM economicbarrier
        WHERE PrivateSector_id = ?
        ORDER BY \`count\` DESC, id ASC
    `, [privateSectorId]);

    return rows;
}

function toCsvValue(value, numeric = false) {
    const normalizedValue = value instanceof Date
        ? value.toISOString()
        : value ?? "";

    if (numeric && normalizedValue !== "") {
        const number = Number(normalizedValue);
        if (Number.isFinite(number)) {
            return String(number);
        }
    }

    return `"${String(normalizedValue).replace(/"/g, '""')}"`;
}

function createCsv(columns, rows) {
    const lines = [columns.map(({ label }) => label).join(";")];

    rows.forEach((row) => {
        lines.push(columns.map(({ key, numeric }) => (
            toCsvValue(row[key], numeric)
        )).join(";"));
    });

    return `\uFEFF${lines.join("\r\n")}`;
}

async function getDatasets(req, res) {
    try {
        const periods = await getPeriods();

        if (periods.length === 0) {
            return res.json({
                periods: [],
                datasets: []
            });
        }

        const datasetsByPeriod = await Promise.all(
            periods.map(async ({ id, semester }) => {
                const datasetTypes = Object.keys(datasetDefinitions);
                const datasets = await Promise.all(
                    datasetTypes.map(async (tipo) => {
                        const rows = await getDatasetRows(tipo, id);
                        return {
                            tipo,
                            etiqueta: datasetDefinitions[tipo].etiqueta,
                            nombre: datasetDefinitions[tipo].nombre,
                            titulo: datasetDefinitions[tipo].titulo,
                            periodo: semester,
                            descripcion: datasetDefinitions[tipo].descripcion,
                            registros: rows.length,
                            archivo: `${datasetDefinitions[tipo].archivo}_${semester.replace(/\s+/g, "_")}.csv`
                        };
                    })
                );

                return datasets.filter((dataset) => dataset.registros > 0);
            })
        );

        return res.json({
            periods: periods.map(({ semester }) => semester),
            datasets: datasetsByPeriod.flat()
        });
    } catch (error) {
        console.error("Error al consultar Datos Abiertos:", error);
        return res.status(500).json({ message: "No fue posible cargar los datos." });
    }
}

async function downloadDataset(req, res) {
    const { tipo } = req.params;
    const definition = datasetDefinitions[tipo];

    if (!definition) {
        return res.status(400).json({ message: "El tipo de dataset no es válido." });
    }

    try {
        const requestedSemester = req.query.semester;
        const selectedPeriod = requestedSemester
            ? await getPrivateSectorBySemester(requestedSemester)
            : (await getPeriods())[0];

        if (!selectedPeriod) {
            return res.status(404).json({
                message: "No hay datos disponibles para este periodo."
            });
        }

        const rows = await getDatasetRows(tipo, selectedPeriod.id);
        if (rows.length === 0) {
            return res.status(404).json({
                message: "No hay datos disponibles para este periodo."
            });
        }

        const period = String(selectedPeriod.semester || "sin-periodo")
            .trim()
            .replace(/[^a-zA-Z0-9_-]+/g, "_");
        const filename = `${definition.archivo}_${period}.csv`;

        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
        const csvRows = tipo === "sector-privado"
            ? rows.map((row) => ({
                ...row,
                investmentPercentage: Number(row.companyCount) > 0
                    ? Number(
                        (
                            Number(row.positiveCount) / Number(row.companyCount) * 100
                        ).toFixed(2)
                    )
                    : ""
            }))
            : rows.map((row) => ({
                semester: selectedPeriod.semester,
                ...row
            }));
        return res.send(createCsv(definition.columnas, csvRows));
    } catch (error) {
        console.error("Error al generar CSV de Datos Abiertos:", error);
        return res.status(500).json({ message: "No fue posible generar el archivo CSV." });
    }
}

function normalizeSurveySemester(value) {
    const semester = String(value || "").trim().toUpperCase().replace(/\s+/g, " ");

    if (!/^S[12] \d{4}$/.test(semester)) {
        const error = new Error("El semestre debe tener el formato S1 2026 o S2 2026.");
        error.statusCode = 400;
        throw error;
    }

    return semester;
}

async function getSurveySemesters(req, res) {
    try {
        const [rows] = await db.query(`
            SELECT semester, COUNT(*) AS surveyCount
            FROM privatesectorRespondents
            GROUP BY semester
            ORDER BY
                CAST(SUBSTRING_INDEX(semester, ' ', -1) AS UNSIGNED) DESC,
                CAST(SUBSTRING(semester, 2, 1) AS UNSIGNED) DESC
        `);

        return res.json(rows);
    } catch (error) {
        console.error("Error al consultar semestres de encuestas SPE:", error);
        return res.status(500).json({
            message: "No fue posible cargar los semestres de encuestas SPE."
        });
    }
}

async function downloadSurveyCsv(req, res) {
    let semester;

    try {
        semester = normalizeSurveySemester(req.query.semester);
    } catch (error) {
        return res.status(error.statusCode || 400).json({
            message: error.message
        });
    }

    try {
        const definition = getOfficialSurveyCsvDefinition();
        const [rows] = await db.query(`
            SELECT
                respondent.id AS respondentId,
                DATE_FORMAT(respondent.survey_date, '%Y-%m-%d') AS surveyDate,
                question.question_code AS questionCode,
                answer.response
            FROM privatesectorRespondents respondent
            LEFT JOIN privatesectorAnswers answer
                ON answer.respondent_id = respondent.id
            LEFT JOIN privatesectorQuestions question
                ON question.id = answer.question_id
            WHERE respondent.semester = ?
            ORDER BY
                respondent.id ASC,
                CAST(SUBSTRING(question.question_code, 2) AS UNSIGNED) ASC
        `, [semester]);

        if (rows.length === 0) {
            return res.status(404).json({
                message: "No hay encuestas SPE disponibles para este semestre."
            });
        }

        const respondentsById = new Map();
        for (const row of rows) {
            let respondent = respondentsById.get(row.respondentId);
            if (!respondent) {
                respondent = {
                    id: row.respondentId,
                    surveyDate: row.surveyDate || "",
                    answers: new Map()
                };
                respondentsById.set(row.respondentId, respondent);
            }

            if (row.questionCode) {
                respondent.answers.set(row.questionCode, row.response ?? "");
            }
        }

        const content = createSurveyCsv(
            definition,
            [...respondentsById.values()]
        );
        const safeSemester = semester.replace(/\s+/g, "_");

        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader(
            "Content-Disposition",
            `attachment; filename="encuestas_spe_${safeSemester}.csv"`
        );
        res.setHeader("Cache-Control", "private, no-store");
        res.setHeader("X-Content-Type-Options", "nosniff");

        return res.send(content);
    } catch (error) {
        console.error("Error al generar CSV de encuestas SPE:", error);
        return res.status(500).json({
            message: "No fue posible generar el CSV de encuestas SPE."
        });
    }
}

module.exports = {
    downloadDataset,
    downloadSurveyCsv,
    getDatasets,
    getSurveySemesters
};