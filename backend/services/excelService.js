const XLSX = require("xlsx");
const { normalizeText, normalizeObjectValues } = require("../utils/encoding");

function normalizeForComparison(value) {
    return String(value ?? "")
        .trim()
        .normalize("NFC")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

function investmentColumnError() {
    const error = new Error(
        "No se pudo identificar la columna de Propensión a Invertir."
    );
    error.statusCode = 400;
    return error;
}

function readExcel(filePath) {
    const workbook = XLSX.readFile(filePath, { type: "file" });
    const sheets = workbook.SheetNames;

    console.log("Hojas encontradas:");
    console.log(sheets);

    const expectationsSheet = workbook.Sheets[sheets[0]];
    const barriersSheet = workbook.Sheets[sheets[2]];
    const investmentSheetName = sheets.find((name) => (
        normalizeForComparison(name).includes("propension a invertir")
    ));

    if (!investmentSheetName) {
        throw investmentColumnError();
    }

    const investmentSheet = workbook.Sheets[investmentSheetName];

    const expectations = XLSX.utils.sheet_to_json(expectationsSheet, {
        raw: false,
        defval: ""
    }).map((row) => normalizeObjectValues(row));

    const investment = XLSX.utils.sheet_to_json(investmentSheet, {
        raw: false,
        defval: ""
    }).map((row) => normalizeObjectValues(row));
    const investmentColumns = Object.keys(investment[0] || {}).filter((column) => {
        const normalizedColumn = normalizeForComparison(column);
        return (
            normalizedColumn.includes("invert")
            || normalizedColumn.includes("inversion")
        )
            && (
                normalizedColumn.includes("planea")
                || normalizedColumn.includes("intencion")
            );
    });

    if (investmentColumns.length !== 1) {
        throw investmentColumnError();
    }
    const investmentHeader = XLSX.utils.sheet_to_json(investmentSheet, {
        raw: false,
        defval: "",
        header: 1
    })[0] || [];
    const investmentColumnIndex = investmentHeader.findIndex((column) => (
        normalizeForComparison(column)
        === normalizeForComparison(investmentColumns[0])
    ));
    const investmentRange = XLSX.utils.decode_range(investmentSheet["!ref"]);

    const barriers = XLSX.utils.sheet_to_json(barriersSheet, {
        raw: false,
        defval: ""
    }).map((row) => normalizeObjectValues(row));

    return {
        expectations,
        investment,
        investmentColumn: investmentColumns[0],
        investmentColumnIndex: investmentRange.s.c + investmentColumnIndex,
        investmentHeaderRow: investmentRange.s.r,
        investmentLastRow: investmentRange.e.r,
        investmentSheet,
        barriers
    };
}

function processExcel(filePath) {
    const data = readExcel(filePath);

    let positiveCount = 0;
    let negativeCount = 0;
    const invalidResponses = [];

    for (
        let rowIndex = data.investmentHeaderRow + 1;
        rowIndex <= data.investmentLastRow;
        rowIndex++
    ) {
        const cell = data.investmentSheet[
            XLSX.utils.encode_cell({
                r: rowIndex,
                c: data.investmentColumnIndex
            })
        ];
        const rawValue = cell ? XLSX.utils.format_cell(cell).trim() : "";
        const value = normalizeForComparison(rawValue);

        if (value === "si") {
            positiveCount++;
        } else if (value === "no") {
            negativeCount++;
        } else {
            invalidResponses.push({
                row: rowIndex + 1,
                value: rawValue || "[vacía]"
            });
        }
    }

    if (invalidResponses.length > 0) {
        const details = invalidResponses
            .map(({ row, value }) => `fila ${row}: ${value}`)
            .join("; ");
        const error = new Error(
            `No se pudo importar el archivo. ${details}. Solo se permiten Sí y No.`
        );
        error.statusCode = 400;
        throw error;
    }

    const companyCount = positiveCount + negativeCount;

    if (companyCount === 0) {
        const error = new Error(
            "La columna de Propensión a Invertir no contiene respuestas válidas."
        );
        error.statusCode = 400;
        throw error;
    }

    const macro = [];

    if (data.expectations.length > 0) {
        Object.keys(data.expectations[0]).forEach((column, index) => {
            const counts = {};

            data.expectations.forEach((row) => {
                const answer = normalizeText(row[column]);

                if (answer) {
                    if (!counts[answer]) {
                        counts[answer] = 0;
                    }

                    counts[answer]++;
                }
            });

            Object.keys(counts).forEach((answer) => {
                macro.push({
                    name: answer,
                    count: counts[answer],
                    questionNumber: index + 1
                });
            });
        });
    }

    const barriers = {};

    data.barriers.forEach((row) => {
        Object.values(row).forEach((value) => {
            const normalizedValue = normalizeText(value);

            if (normalizedValue) {
                if (!barriers[normalizedValue]) {
                    barriers[normalizedValue] = 0;
                }

                barriers[normalizedValue]++;
            }
        });
    });

    return {
        companyCount,
        positiveCount,
        macro,
        barriers
    };
}

module.exports = {
    readExcel,
    processExcel
};