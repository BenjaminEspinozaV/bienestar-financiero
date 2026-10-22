const assert = require("node:assert/strict");
const path = require("node:path");
const test = require("node:test");
const XLSX = require("xlsx");
const {
    SurveyValidationError,
    parseSurveyWorkbook
} = require("../services/privateSectorSurveyParser");

const templatePath = path.resolve(
    __dirname,
    "../templates/Plantilla_Encuesta_Sector_Privado.xlsx"
);

function makeCompletedWorkbook(rowCount = 1) {
    const workbook = XLSX.readFile(templatePath, {
        cellStyles: true,
        cellDates: true
    });
    const data = workbook.Sheets.Datos;
    const legendRows = XLSX.utils.sheet_to_json(workbook.Sheets.Leyenda, {
        header: 1,
        defval: null,
        blankrows: false
    });
    const questions = legendRows.slice(1).filter((row) => row[0]);
    const headers = XLSX.utils.sheet_to_json(data, {
        header: 1,
        defval: null,
        blankrows: false
    })[0];

    for (let respondentIndex = 0; respondentIndex < rowCount; respondentIndex += 1) {
        const rowIndex = respondentIndex + 1;
        const dateColumn = headers.indexOf("fecha");
        data[XLSX.utils.encode_cell({ r: rowIndex, c: dateColumn })] = {
            t: "s",
            v: "20/10/2026"
        };

        for (const [index, question] of questions.entries()) {
            const headerIndex = headers.indexOf(question[1]);
            const choices = String(question[3]).split(/\s*\|\s*/);
            let value = choices[0].split("=").map((part) => part.trim())[0];
            if (question[0] === "P23") value = respondentIndex % 2 === 0 ? "A" : "B";
            if (question[0] === "P24" && respondentIndex % 2 !== 0) continue;
            if (question[0] === "P35") value = "A;B";
            if (question[0] === "P36") value = "A;B";
            if (question[0] === "P43") value = respondentIndex % 2 === 0 ? "A" : "B";
            if (question[0] === "P44") {
                if (respondentIndex % 2 !== 0) continue;
                value = "Ampliar capacidad productiva";
            }
            if (question[0] === "P45") {
                if (respondentIndex % 2 === 0) continue;
                value = "Incertidumbre económica";
            }

            if (question[0] === "P24" && respondentIndex % 2 === 0) value = "A";
            data[XLSX.utils.encode_cell({ r: rowIndex, c: headerIndex })] = {
                t: "s",
                v: value
            };
            assert.ok(index >= 0);
        }
    }

    return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
}

test("parses five respondents and all 53 official questions", () => {
    const result = parseSurveyWorkbook(makeCompletedWorkbook(5));
    assert.equal(result.questions.length, 53);
    assert.equal(result.respondents.length, 5);
    assert.equal(result.respondents[0].surveyDate, "2026-10-20");
    assert.equal(result.respondents[0].answers.length, 52);
    assert.equal(
        result.respondents[0].answers.find((answer) => answer.questionCode === "P35").response,
        "A;B"
    );
});

test("skips blank rows and accepts optional answers left empty", () => {
    const result = parseSurveyWorkbook(makeCompletedWorkbook(1));
    assert.equal(result.respondents.length, 1);
    assert.ok(result.respondents[0].answers.length < 53);
});

test("reports invalid answers with Excel row and official question code", () => {
    const workbook = XLSX.read(makeCompletedWorkbook(1), { type: "buffer" });
    const data = workbook.Sheets.Datos;
    const headers = XLSX.utils.sheet_to_json(data, { header: 1, defval: null })[0];
    data[XLSX.utils.encode_cell({ r: 1, c: headers.indexOf("p01_depto") })] = {
        t: "s",
        v: "Z"
    };
    const invalidBuffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

    assert.throws(
        () => parseSurveyWorkbook(invalidBuffer),
        (error) => {
            assert.ok(error instanceof SurveyValidationError);
            assert.equal(error.errors[0].row, 2);
            assert.equal(error.errors[0].questionCode, "P01");
            return true;
        }
    );
});

test("rejects a populated id_publico column", () => {
    const workbook = XLSX.read(makeCompletedWorkbook(1), { type: "buffer" });
    workbook.Sheets.Datos.A2 = { t: "s", v: "MANUAL-ID" };
    const invalidBuffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

    assert.throws(
        () => parseSurveyWorkbook(invalidBuffer),
        (error) => error.errors.some((item) => item.reason.includes("id_publico"))
    );
});

test("rejects an invalid calendar date", () => {
    const workbook = XLSX.read(makeCompletedWorkbook(1), { type: "buffer" });
    const data = workbook.Sheets.Datos;
    const headers = XLSX.utils.sheet_to_json(data, { header: 1, defval: null })[0];
    data[XLSX.utils.encode_cell({ r: 1, c: headers.indexOf("fecha") })] = {
        t: "s",
        v: "31/02/2026"
    };
    const invalidBuffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

    assert.throws(
        () => parseSurveyWorkbook(invalidBuffer),
        (error) => error.errors.some((item) => item.questionCode === "fecha")
    );
});

test("accepts a real Excel date value", () => {
    const workbook = XLSX.read(makeCompletedWorkbook(1), { type: "buffer" });
    const data = workbook.Sheets.Datos;
    const headers = XLSX.utils.sheet_to_json(data, { header: 1, defval: null })[0];
    data[XLSX.utils.encode_cell({ r: 1, c: headers.indexOf("fecha") })] = {
        t: "d",
        v: new Date(Date.UTC(2026, 9, 20)),
        z: "dd/mm/yyyy"
    };
    const dateBuffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

    assert.equal(
        parseSurveyWorkbook(dateBuffer).respondents[0].surveyDate,
        "2026-10-20"
    );
});

test("enforces the maximum number of options for multi-select questions", () => {
    const workbook = XLSX.read(makeCompletedWorkbook(1), { type: "buffer" });
    const data = workbook.Sheets.Datos;
    const headers = XLSX.utils.sheet_to_json(data, { header: 1, defval: null })[0];
    data[XLSX.utils.encode_cell({ r: 1, c: headers.indexOf("p35_instr") })] = {
        t: "s",
        v: "A;B;C;D"
    };
    const invalidBuffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

    assert.throws(
        () => parseSurveyWorkbook(invalidBuffer),
        (error) => error.errors.some(
            (item) => item.questionCode === "P35" && item.reason.includes("máximo 3")
        )
    );
});

test("rejects workbooks without the Datos sheet", () => {
    const workbook = XLSX.readFile(templatePath);
    delete workbook.Sheets.Datos;
    workbook.SheetNames = workbook.SheetNames.filter((name) => name !== "Datos");
    const invalidBuffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

    assert.throws(
        () => parseSurveyWorkbook(invalidBuffer),
        /hoja Datos/
    );
});

test("rejects non-XLSX data even if it is sent with an .xlsx filename", () => {
    assert.throws(
        () => parseSurveyWorkbook(Buffer.from("not an Excel file")),
        /no es un Excel XLSX válido/
    );
});

test("rejects a modified question option in the uploaded legend", () => {
    const workbook = XLSX.read(makeCompletedWorkbook(1), { type: "buffer" });
    const legend = workbook.Sheets.Leyenda;
    legend.D2 = { t: "s", v: "A=Opción no oficial | B=La Paz | C=Cochabamba" };
    const invalidBuffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

    assert.throws(
        () => parseSurveyWorkbook(invalidBuffer),
        /no coincide con el cuestionario oficial/
    );
});
