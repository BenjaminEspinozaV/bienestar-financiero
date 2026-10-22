const assert = require("node:assert/strict");
const { createServer } = require("node:http");
const test = require("node:test");
const express = require("express");
const dbPath = require.resolve("../config/db");
const dbMock = {
    execute: async () => [[]]
};

require.cache[dbPath] = {
    id: dbPath,
    filename: dbPath,
    loaded: true,
    exports: dbMock
};

const importHistoryModel = require("../models/privateSectorSurveyImportHistory");
const importHistoryController = require("../controllers/privateSectorSurveyImportHistoryController");
const privateSectorRoutes = require("../routes/privateSectorRoutes");
const { requireRole } = require("../middleware/authMiddleware");

test("consulta solo importaciones del semestre y devuelve campos no sensibles", async () => {
    let query;
    let parameters;
    dbMock.execute = async (sql, values) => {
        query = sql;
        parameters = values;
        return [[{
            fileName: "encuestas.xlsx",
            createdAt: "2026-06-30T12:00:00.000Z",
            semester: "S1 2026",
            surveyCount: "8",
            answerCount: "416",
            id: 10,
            file_sha256: "private-hash"
        }]];
    };

    const imports = await importHistoryModel.getImportHistory("S1 2026");

    assert.deepEqual(parameters, ["S1 2026"]);
    assert.match(query, /FROM privatesectorSurveyImports/);
    assert.match(query, /WHERE semester = \?/);
    assert.match(query, /ORDER BY created_at DESC, id DESC/);
    assert.doesNotMatch(query, /file_sha256|company_code|respondent_id|survey_date/i);
    assert.deepEqual(imports, [{
        fileName: "encuestas.xlsx",
        createdAt: "2026-06-30T12:00:00.000Z",
        semester: "S1 2026",
        surveyCount: 8,
        answerCount: 416,
        status: "Importación exitosa"
    }]);
});

test("rechaza semestres inválidos sin consultar la base de datos", async () => {
    let queryExecuted = false;
    dbMock.execute = async () => {
        queryExecuted = true;
        return [[]];
    };

    let statusCode;
    let body;
    await importHistoryController.getImportHistory(
        { query: { semester: "S3 2026" } },
        {
            status(code) {
                statusCode = code;
                return this;
            },
            json(value) {
                body = value;
                return this;
            }
        }
    );

    assert.equal(statusCode, 400);
    assert.equal(body.message, "El semestre debe tener el formato S1 2026 o S2 2026.");
    assert.equal(queryExecuted, false);
});

test("el endpoint rechaza solicitudes anónimas", async (t) => {
    const app = express();
    app.use("/pulsoApi/private-sector", privateSectorRoutes);
    const server = createServer(app);

    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    t.after(() => new Promise((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
    }));

    const response = await fetch(
        `http://127.0.0.1:${server.address().port}/pulsoApi/private-sector/survey-imports?semester=S1%202026`
    );

    assert.equal(response.status, 401);
    assert.equal((await response.json()).message, "Token requerido");
});

test("solo ADMIN, SUPERVISOR y SURVEYOR pasan la autorización del historial", () => {
    const middleware = requireRole("ADMIN", "SUPERVISOR", "SURVEYOR");

    for (const role of ["ADMIN", "SUPERVISOR", "SURVEYOR"]) {
        let nextCalled = false;
        middleware(
            { user: { role } },
            {},
            () => {
                nextCalled = true;
            }
        );
        assert.equal(nextCalled, true);
    }

    for (const role of ["USER", "GUEST"]) {
        let statusCode;
        let nextCalled = false;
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
});
