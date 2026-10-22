const fs = require("fs");
const path = require("path");
const XLSX = require("xlsx");

const EXPECTED_QUESTION_COUNT = 53;
const REQUIRED_HEADERS = ["id_publico", "fecha"];
const MAX_REPORTED_ERRORS = 100;

class SurveyValidationError extends Error {
    constructor(message, errors = []) {
        super(message);
        this.name = "SurveyValidationError";
        this.statusCode = 400;
        this.errors = errors;
    }
}

function cellValue(sheet, row, column) {
    const cell = sheet[XLSX.utils.encode_cell({ r: row, c: column })];
    return cell ? cell.v : null;
}

function isBlank(value) {
    return value === null || value === undefined
        || (typeof value === "string" && value.trim() === "");
}

function toCellText(value) {
    if (typeof value === "string") return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) {
        return String(value);
    }
    return null;
}

function parseOptions(value) {
    const text = String(value || "").trim();
    if (/^\(texto libre\s*\/\s*numero\)$/i.test(text)) {
        return { type: "text", options: new Map(), maximumSelections: null };
    }

    const options = new Map();
    for (const option of text.split(/\s*\|\s*/)) {
        const match = /^([A-Z0-9]+)\s*=\s*(.+)$/i.exec(option.trim());
        if (!match) {
            throw new SurveyValidationError(
                `La lista de opciones oficiales está incompleta o tiene un formato inválido: "${text}".`
            );
        }
        const code = match[1].toUpperCase();
        if (options.has(code)) {
            throw new SurveyValidationError(
                `La leyenda contiene la opción duplicada ${code}.`
            );
        }
        options.set(code, match[2].trim());
    }

    return {
        type: "choice",
        options,
        maximumSelections: null
    };
}

function normalizeOption(value, options) {
    const text = value.trim();
    const codeAndLabel = /^([A-Z0-9]+)\s*=\s*(.+)$/i.exec(text);
    if (codeAndLabel) {
        const code = codeAndLabel[1].toUpperCase();
        const label = options.get(code);
        if (label && label.localeCompare(codeAndLabel[2].trim(), undefined, {
            sensitivity: "accent"
        }) === 0) {
            return code;
        }
        return null;
    }

    const code = text.toUpperCase();
    if (options.has(code)) return code;

    for (const [optionCode, label] of options) {
        if (label.localeCompare(text, undefined, { sensitivity: "accent" }) === 0) {
            return optionCode;
        }
    }
    return null;
}

function parseQuestionDefinitions(legend) {
    if (!legend || !legend["!ref"]) {
        throw new SurveyValidationError("El archivo no contiene la hoja Leyenda.");
    }

    const range = XLSX.utils.decode_range(legend["!ref"]);
    const legendHeaders = [];
    for (let column = range.s.c; column <= range.e.c; column += 1) {
        legendHeaders.push(String(cellValue(legend, range.s.r, column) || "").trim());
    }
    const headerIndex = new Map(legendHeaders.map((header, index) => [header, index]));
    for (const header of ["Codigo", "Columna", "Pregunta", "Opciones"]) {
        if (!headerIndex.has(header)) {
            throw new SurveyValidationError(
                `La hoja Leyenda no contiene la columna requerida "${header}".`
            );
        }
    }

    const questions = [];
    const seenCodes = new Set();
    const seenColumns = new Set();

    for (let row = range.s.r + 1; row <= range.e.r; row += 1) {
        const code = String(cellValue(legend, row, range.s.c + headerIndex.get("Codigo")) || "").trim();
        if (!code) continue;

        const column = String(cellValue(legend, row, range.s.c + headerIndex.get("Columna")) || "").trim();
        const text = String(cellValue(legend, row, range.s.c + headerIndex.get("Pregunta")) || "").trim();
        const rawOptions = String(cellValue(legend, row, range.s.c + headerIndex.get("Opciones")) || "").trim();

        if (!/^P\d{2}$/.test(code) || !column || !text || !rawOptions) {
            throw new SurveyValidationError(
                `La definición de la pregunta ${code || "(sin código)"} en la hoja Leyenda está incompleta.`
            );
        }
        if (seenCodes.has(code) || seenColumns.has(column)) {
            throw new SurveyValidationError(
                `La hoja Leyenda contiene códigos o columnas duplicados para ${code}.`
            );
        }

        const parsedOptions = parseOptions(rawOptions);
        const normalizedQuestion = text.toLowerCase();
        const isMultiSelect =
            normalizedQuestion.includes("marque")
            || normalizedQuestion.includes("máx.")
            || normalizedQuestion.includes("max.");
        let maximumSelections = null;
        const maximumMatch = /(?:hasta|máx\.?|max\.?)\s*(\d+)/i.exec(text);
        if (maximumMatch) maximumSelections = Number(maximumMatch[1]);

        questions.push({
            code,
            column,
            text,
            type: parsedOptions.type === "text"
                ? "text"
                : isMultiSelect ? "multi" : "choice",
            options: parsedOptions.options,
            maximumSelections
        });
        seenCodes.add(code);
        seenColumns.add(column);
    }

    const expectedCodes = Array.from(
        { length: EXPECTED_QUESTION_COUNT },
        (_, index) => `P${String(index + 1).padStart(2, "0")}`
    );
    const missingCodes = expectedCodes.filter((code) => !seenCodes.has(code));
    const unexpectedCodes = [...seenCodes].filter((code) => !expectedCodes.includes(code));
    if (
        questions.length !== EXPECTED_QUESTION_COUNT
        || missingCodes.length > 0
        || unexpectedCodes.length > 0
    ) {
        throw new SurveyValidationError(
            `La hoja Leyenda debe definir exactamente las 53 preguntas oficiales. Faltantes: ${missingCodes.join(", ") || "ninguna"}.`
        );
    }

    return questions;
}

function getOfficialTemplateDefinition() {
    const officialPath = path.resolve(
        __dirname,
        "../templates/Plantilla_Encuesta_Sector_Privado.xlsx"
    );
    const officialBuffer = fs.readFileSync(officialPath);
    const officialWorkbook = XLSX.read(officialBuffer, {
        type: "buffer",
        cellDates: true
    });
    const officialData = officialWorkbook.Sheets.Datos;
    const officialRange = XLSX.utils.decode_range(officialData["!ref"]);
    const headers = [];
    for (let column = officialRange.s.c; column <= officialRange.e.c; column += 1) {
        const header = String(cellValue(officialData, officialRange.s.r, column) || "").trim();
        if (header) headers.push(header);
    }

    return {
        questions: parseQuestionDefinitions(officialWorkbook.Sheets.Leyenda),
        headers
    };
}

function getOfficialQuestionDefinitions() {
    return getOfficialTemplateDefinition().questions;
}

function assertOfficialQuestionDefinitions(uploaded, official) {
    const officialByCode = new Map(
        official.map((question) => [question.code, question])
    );

    for (const question of uploaded) {
        const officialQuestion = officialByCode.get(question.code);
        const sameOptions = officialQuestion
            && JSON.stringify([...question.options]) === JSON.stringify([...officialQuestion.options]);
        if (
            !officialQuestion
            || question.column !== officialQuestion.column
            || question.text !== officialQuestion.text
            || question.type !== officialQuestion.type
            || question.maximumSelections !== officialQuestion.maximumSelections
            || !sameOptions
        ) {
            throw new SurveyValidationError(
                `La definición de ${question.code} en la hoja Leyenda no coincide con el cuestionario oficial.`
            );
        }
    }

    return official;
}

function parseSurveyDate(value, cell) {
    if (value instanceof Date && !Number.isNaN(value.getTime())) {
        return value.toISOString().slice(0, 10);
    }

    if (typeof value === "number" && cell && XLSX.SSF.is_date(cell.z)) {
        const parsed = XLSX.SSF.parse_date_code(value);
        if (!parsed || !parsed.y || !parsed.m || !parsed.d) return null;
        return `${String(parsed.y).padStart(4, "0")}-${String(parsed.m).padStart(2, "0")}-${String(parsed.d).padStart(2, "0")}`;
    }

    if (typeof value !== "string") return null;
    const text = value.trim();
    let year;
    let month;
    let day;

    let match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
    if (match) {
        [, year, month, day] = match;
    } else {
        match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
        if (!match) return null;
        [, day, month, year] = match;
    }

    const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
    if (
        date.getUTCFullYear() !== Number(year)
        || date.getUTCMonth() + 1 !== Number(month)
        || date.getUTCDate() !== Number(day)
    ) {
        return null;
    }
    return `${year}-${month}-${day}`;
}

function validateAnswer(question, value) {
    const text = toCellText(value);
    if (text === null) {
        return { error: "El formato de respuesta no es válido." };
    }
    if (question.type === "text") {
        return { response: text };
    }

    const selections = question.type === "multi"
        ? text.split(";").map((part) => part.trim())
        : [text];
    if (selections.some((selection) => !selection)) {
        return { error: "La respuesta contiene una opción vacía." };
    }
    if (question.type === "choice" && selections.length !== 1) {
        return { error: "Seleccione una sola opción para esta pregunta." };
    }
    if (
        question.maximumSelections !== null
        && selections.length > question.maximumSelections
    ) {
        return {
            error: `Se permiten como máximo ${question.maximumSelections} opciones.`
        };
    }

    const normalizedSelections = selections.map((selection) =>
        normalizeOption(selection, question.options)
    );
    if (normalizedSelections.some((selection) => selection === null)) {
        return {
            error: "La respuesta no coincide con ninguna opción oficial de la hoja Leyenda."
        };
    }
    if (new Set(normalizedSelections).size !== normalizedSelections.length) {
        return { error: "La respuesta repite una opción." };
    }

    return { response: normalizedSelections.join(";") };
}

function addError(errors, error) {
    if (errors.length < MAX_REPORTED_ERRORS) errors.push(error);
}

function parseSurveyWorkbook(buffer) {
    if (
        !Buffer.isBuffer(buffer)
        || buffer.length < 4
        || buffer[0] !== 0x50
        || buffer[1] !== 0x4b
    ) {
        throw new SurveyValidationError("El archivo no es un Excel XLSX válido.");
    }

    let workbook;
    try {
        workbook = XLSX.read(buffer, {
            type: "buffer",
            cellDates: true,
            cellNF: true
        });
    } catch (error) {
        throw new SurveyValidationError(
            "El archivo no es un Excel XLSX válido."
        );
    }

    const data = workbook.Sheets.Datos;
    const legend = workbook.Sheets.Leyenda;
    if (!data || !data["!ref"]) {
        throw new SurveyValidationError(
            "El archivo debe contener una hoja Datos con sus encabezados."
        );
    }
    if (!legend) {
        throw new SurveyValidationError(
            "El archivo debe contener la hoja Leyenda para validar las opciones."
        );
    }

    const officialTemplate = getOfficialTemplateDefinition();
    const uploadedQuestions = parseQuestionDefinitions(legend);
    const questions = assertOfficialQuestionDefinitions(
        uploadedQuestions,
        officialTemplate.questions
    );
    const range = XLSX.utils.decode_range(data["!ref"]);
    if (range.s.r !== 0) {
        throw new SurveyValidationError(
            "La fila 1 de la hoja Datos debe contener los encabezados."
        );
    }

    const headers = new Map();
    const duplicateHeaders = new Set();
    for (let column = range.s.c; column <= range.e.c; column += 1) {
        const header = String(cellValue(data, range.s.r, column) || "").trim();
        if (!header) continue;
        if (headers.has(header)) duplicateHeaders.add(header);
        else headers.set(header, column);
    }
    if (duplicateHeaders.size > 0) {
        throw new SurveyValidationError(
            `La hoja Datos contiene encabezados duplicados: ${[...duplicateHeaders].join(", ")}.`
        );
    }

    const requiredHeaders = [
        ...REQUIRED_HEADERS,
        ...questions.map((question) => question.column)
    ];
    const missingHeaders = requiredHeaders.filter((header) => !headers.has(header));
    if (missingHeaders.length > 0) {
        throw new SurveyValidationError(
            `Faltan columnas requeridas en la hoja Datos: ${missingHeaders.join(", ")}.`
        );
    }
    const expectedHeaders = new Set(officialTemplate.headers);
    const unexpectedHeaders = [...headers.keys()].filter(
        (header) => !expectedHeaders.has(header)
    );
    if (unexpectedHeaders.length > 0) {
        throw new SurveyValidationError(
            `La hoja Datos contiene encabezados que no pertenecen a la plantilla oficial: ${unexpectedHeaders.join(", ")}.`
        );
    }

    const errors = [];
    const respondents = [];
    const rowsWithData = [];
    for (let row = range.s.r + 1; row <= range.e.r; row += 1) {
        let hasValue = false;
        for (let column = range.s.c; column <= range.e.c; column += 1) {
            if (!isBlank(cellValue(data, row, column))) {
                hasValue = true;
                break;
            }
        }
        if (!hasValue) continue;

        const excelRow = row + 1;
        rowsWithData.push(excelRow);
        const surveyId = cellValue(data, row, headers.get("id_publico"));
        const rawDate = cellValue(data, row, headers.get("fecha"));
        const dateCell = data[XLSX.utils.encode_cell({
            r: row,
            c: headers.get("fecha")
        })];
        let hasRowError = false;

        if (!isBlank(surveyId)) {
            addError(errors, {
                row: excelRow,
                reason: "Deje id_publico vacío; Pulso genera el identificador interno."
            });
            hasRowError = true;
        }

        let surveyDate = null;
        if (!isBlank(rawDate)) {
            surveyDate = parseSurveyDate(rawDate, dateCell);
            if (!surveyDate) {
                addError(errors, {
                    row: excelRow,
                    questionCode: "fecha",
                    reason: "La fecha debe ser válida y usar DD/MM/YYYY o YYYY-MM-DD."
                });
                hasRowError = true;
            }
        }

        const answers = [];
        const responseByCode = new Map();
        for (const question of questions) {
            const value = cellValue(data, row, headers.get(question.column));
            if (isBlank(value)) continue;

            const result = validateAnswer(question, value);
            if (result.error) {
                addError(errors, {
                    row: excelRow,
                    questionCode: question.code,
                    question: question.text,
                    reason: result.error
                });
                hasRowError = true;
                continue;
            }
            answers.push({ questionCode: question.code, response: result.response });
            responseByCode.set(question.code, result.response);
        }

        const conditionalAnswers = [
            {
                conditionCode: "P23",
                expectedResponse: "B",
                dependentCode: "P24",
                reason: "P24 solo corresponde cuando P23 indica que la empresa cuenta con certificaciones."
            },
            {
                conditionCode: "P43",
                expectedResponse: "B",
                dependentCode: "P44",
                reason: "P44 corresponde a la razón para invertir y no debe completarse si P43 indica que no realizará inversiones."
            },
            {
                conditionCode: "P43",
                expectedResponse: "A",
                dependentCode: "P45",
                reason: "P45 corresponde a la razón para no invertir y no debe completarse si P43 indica que realizará inversiones."
            }
        ];
        for (const condition of conditionalAnswers) {
            if (
                responseByCode.has(condition.conditionCode)
                && responseByCode.get(condition.conditionCode) === condition.expectedResponse
                && responseByCode.has(condition.dependentCode)
            ) {
                const dependentQuestion = questions.find(
                    (question) => question.code === condition.dependentCode
                );
                addError(errors, {
                    row: excelRow,
                    questionCode: condition.dependentCode,
                    question: dependentQuestion.text,
                    reason: condition.reason
                });
                hasRowError = true;
            }
        }

        if (!hasRowError) respondents.push({ surveyDate, answers });
    }

    if (errors.length > 0) {
        throw new SurveyValidationError(
            `El archivo contiene ${errors.length}${errors.length === MAX_REPORTED_ERRORS ? " o más" : ""} error(es). No se guardó ninguna encuesta.`,
            errors
        );
    }
    if (rowsWithData.length === 0) {
        throw new SurveyValidationError(
            "La hoja Datos no contiene filas de empresas para importar."
        );
    }

    return { questions, respondents };
}

module.exports = {
    SurveyValidationError,
    parseSurveyWorkbook,
    getOfficialQuestionDefinitions
};
