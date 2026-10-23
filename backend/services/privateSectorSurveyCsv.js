const path = require("path");
const XLSX = require("xlsx");

let officialDefinition;

function getOfficialSurveyCsvDefinition() {
    if (officialDefinition) {
        return officialDefinition;
    }

    const templatePath = path.resolve(
        __dirname,
        "../templates/Plantilla_Encuesta_Sector_Privado.xlsx"
    );
    const workbook = XLSX.readFile(templatePath, { cellDates: true });
    const dataSheet = workbook.Sheets.Datos;
    const legendSheet = workbook.Sheets.Leyenda;

    if (!dataSheet || !legendSheet) {
        throw new Error("La plantilla oficial SPE no contiene Datos y Leyenda.");
    }

    const dataRows = XLSX.utils.sheet_to_json(dataSheet, {
        header: 1,
        blankrows: false
    });
    const legendRows = XLSX.utils.sheet_to_json(legendSheet, {
        header: 1,
        blankrows: false
    });
    const headers = dataRows[0]?.map((value) => String(value || "").trim()) || [];
    const questionCodeByColumn = new Map(
        legendRows.slice(1).map(([code, column]) => [
            String(column || "").trim(),
            String(code || "").trim()
        ])
    );
    const questionCodes = headers.map((header, index) => (
        index < 2 ? null : questionCodeByColumn.get(header)
    ));

    if (
        headers.length !== 55
        || headers[0] !== "id_publico"
        || headers[1] !== "fecha"
        || questionCodes.slice(2).some((code) => !/^P\d{2}$/.test(code || ""))
        || legendRows.length !== 54
    ) {
        throw new Error("La plantilla oficial SPE no tiene las 55 columnas esperadas.");
    }

    officialDefinition = Object.freeze({
        headers: Object.freeze(headers),
        questionCodes: Object.freeze(questionCodes)
    });

    return officialDefinition;
}

function escapeCsvValue(value) {
    let text = value === null || value === undefined ? "" : String(value);

    if (/^[\u0000-\u0020]*[=+\-@]/.test(text)) {
        text = `'${text}`;
    }

    return `"${text.replace(/"/g, '""')}"`;
}

function createSurveyCsv(definition, respondents) {
    const lines = [
        definition.headers.map(escapeCsvValue).join(";")
    ];

    for (const respondent of respondents) {
        const values = definition.headers.map((header, index) => {
            if (index === 0) {
                return respondent.id;
            }
            if (index === 1) {
                return respondent.surveyDate;
            }

            return respondent.answers.get(definition.questionCodes[index]) ?? "";
        });
        lines.push(values.map(escapeCsvValue).join(";"));
    }

    return `\uFEFF${lines.join("\r\n")}\r\n`;
}

module.exports = {
    createSurveyCsv,
    escapeCsvValue,
    getOfficialSurveyCsvDefinition
};
