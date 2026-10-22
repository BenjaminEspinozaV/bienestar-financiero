const assert = require("node:assert/strict");
const { createServer } = require("node:http");
const test = require("node:test");
const express = require("express");
const {
    requireRole
} = require("../middleware/authMiddleware");
const datosAbiertosRoutes = require("../routes/datosAbiertosRoutes");
const {
    createSurveyCsv,
    escapeCsvValue,
    getOfficialSurveyCsvDefinition
} = require("../services/privateSectorSurveyCsv");

function parseCsvLine(line) {
    const values = [];
    let value = "";
    let quoted = false;

    for (let index = 0; index < line.length; index += 1) {
        const character = line[index];
        if (character === '"') {
            if (quoted && line[index + 1] === '"') {
                value += '"';
                index += 1;
            } else {
                quoted = !quoted;
            }
        } else if (character === ";" && !quoted) {
            values.push(value);
            value = "";
        } else {
            value += character;
        }
    }

    values.push(value);
    return values;
}

test("usa encabezados y orden de las 55 columnas oficiales", () => {
    const definition = getOfficialSurveyCsvDefinition();

    assert.equal(definition.headers.length, 55);
    assert.equal(definition.headers[0], "id_publico");
    assert.equal(definition.headers[1], "fecha");
    assert.deepEqual(
        definition.questionCodes.slice(2),
        Array.from({ length: 53 }, (_, index) => `P${String(index + 1).padStart(2, "0")}`)
    );
});

test("genera una fila por encuesta y conserva respuestas múltiples y vacíos", () => {
    const definition = getOfficialSurveyCsvDefinition();
    const respondents = [
        {
            id: 12,
            surveyDate: "2026-06-10",
            answers: new Map([
                ["P01", "A"],
                ["P35", "A;B"]
            ])
        },
        {
            id: 13,
            surveyDate: "",
            answers: new Map([["P01", "C"]])
        }
    ];
    const csv = createSurveyCsv(definition, respondents);
    const [headerLine, ...rows] = csv.replace(/^\uFEFF/, "").trimEnd().split("\r\n");
    const headers = parseCsvLine(headerLine);
    const first = parseCsvLine(rows[0]);
    const second = parseCsvLine(rows[1]);

    assert.equal(csv.charCodeAt(0), 0xFEFF);
    assert.equal(headers.length, 55);
    assert.equal(rows.length, 2);
    assert.equal(first.length, 55);
    assert.equal(second.length, 55);
    assert.equal(first[0], "12");
    assert.equal(first[1], "2026-06-10");
    assert.equal(first[2], "A");
    assert.equal(first[36], "A;B");
    assert.equal(first[46], "");
    assert.equal(second[0], "13");
    assert.equal(second[1], "");
    assert.equal(second[46], "");
});

test("neutraliza valores CSV que podrían interpretarse como fórmulas", () => {
    assert.equal(escapeCsvValue("=1+1"), `"'=1+1"`);
    assert.equal(escapeCsvValue("  @SUM(A1)"), `"\'  @SUM(A1)"`);
    assert.equal(escapeCsvValue('texto "citado"'), `"texto ""citado"""`);
});

test("la ruta de exportación rechaza solicitudes sin autenticación", async (t) => {
    const app = express();
    app.use("/api/datos-abiertos", datosAbiertosRoutes);
    const server = createServer(app);

    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    t.after(() => new Promise((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
    }));

    const response = await fetch(
        `http://127.0.0.1:${server.address().port}/api/datos-abiertos/surveys/download?semester=S1%202026`
    );

    assert.equal(response.status, 401);
    assert.equal((await response.json()).message, "Token requerido");
});

test("el permiso de exportación admite ADMIN, SUPERVISOR y SURVEYOR", () => {
    for (const role of ["USER", "GUEST"]) {
        let statusCode;
        let nextCalled = false;
        const middleware = requireRole("ADMIN", "SUPERVISOR", "SURVEYOR");

        middleware(
            { user: { role } },
            {
                status(code) {
                    statusCode = code;
                    return this;
                },
                json() {
                    return this;
                }
            },
            () => {
                nextCalled = true;
            }
        );

        assert.equal(statusCode, 403);
        assert.equal(nextCalled, false);
    }

    for (const role of ["ADMIN", "SUPERVISOR", "SURVEYOR"]) {
        let nextCalled = false;
        requireRole("ADMIN", "SUPERVISOR", "SURVEYOR")(
            { user: { role } },
            {},
            () => {
                nextCalled = true;
            }
        );
        assert.equal(nextCalled, true);
    }
});
