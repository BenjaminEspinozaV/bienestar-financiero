const assert = require("node:assert/strict");
const { createServer } = require("node:http");
const test = require("node:test");
const express = require("express");

const dbPath = require.resolve("../config/db");
const semesterStates = new Map();
const auditEntries = [];
const executedStatements = [];
let failAuditInsert = false;
const dbMock = {
    execute: async () => [[]],
    getConnection: async () => createFakeConnection()
};

require.cache[dbPath] = {
    id: dbPath,
    filename: dbPath,
    loaded: true,
    exports: dbMock
};

function createFakeConnection() {
    let transactionStatus;
    return {
        async beginTransaction() {},
        async commit() {},
        async rollback() {},
        release() {},
        async execute(sql, values = []) {
            const normalizedSql = sql.replace(/\s+/g, " ").trim();
            executedStatements.push({ sql: normalizedSql, values });

            if (normalizedSql.startsWith("INSERT IGNORE INTO privatesectorSurveySemesterStates")) {
                const [semester] = values;
                if (!semesterStates.has(semester)) {
                    semesterStates.set(semester, {
                        status: "OPEN",
                        closedAt: null,
                        closedById: null,
                        closedByName: null
                    });
                }
                return [{ affectedRows: 1 }];
            }

            if (normalizedSql.includes("FROM privatesectorSurveySemesterStates")) {
                const [semester] = values;
                const state = semesterStates.get(semester);
                if (normalizedSql.includes("FOR UPDATE")) {
                    transactionStatus = state?.status;
                }
                return [state ? [{
                    status: state.status,
                    closedAt: state.closedAt,
                    closedById: state.closedById,
                    closedByName: state.closedByName
                }] : []];
            }

            if (normalizedSql.includes("COUNT(DISTINCT respondent.id)")) {
                return [[{ surveyCount: "8", answerCount: "416" }]];
            }

            if (normalizedSql.startsWith("UPDATE privatesectorSurveySemesterStates")) {
                const state = semesterStates.get(values.at(-1));
                if (normalizedSql.includes("status = 'CLOSED'")) {
                    state.status = "CLOSED";
                    state.closedAt = "2026-06-30T12:00:00.000Z";
                    state.closedById = values[0];
                    state.closedByName = values[1];
                } else {
                    state.status = "OPEN";
                }
                return [{ affectedRows: 1 }];
            }

            if (normalizedSql.startsWith("INSERT INTO privatesectorSurveySemesterAudit")) {
                if (failAuditInsert) {
                    throw new Error("Simulated audit write failure");
                }
                auditEntries.push(values);
                return [{ insertId: auditEntries.length }];
            }

            throw new Error(`Unexpected SQL in test: ${normalizedSql}`);
        }
    };
}

const semesterModel = require("../models/privateSectorSurveySemester");
const surveyModel = require("../models/privateSectorSurvey");
const routes = require("../routes/privateSectorRoutes");
const { requireRole } = require("../middleware/authMiddleware");

test.beforeEach(() => {
    semesterStates.clear();
    auditEntries.length = 0;
    executedStatements.length = 0;
    failAuditInsert = false;
});

test("cierra y audita el semestre con conteos y una transacción", async () => {
    const state = await semesterModel.closeSemester({
        semester: "S1 2026",
        adminUserId: 7,
        adminName: "Admin Pulso"
    });

    assert.equal(state.status, "CLOSED");
    assert.equal(state.surveyCount, 8);
    assert.equal(state.answerCount, 416);
    assert.equal(state.closedByName, "Admin Pulso");
    assert.equal(auditEntries.length, 1);
    assert.deepEqual(auditEntries[0], [
        "S1 2026", 7, "Admin Pulso", 8
    ]);
    assert.ok(executedStatements.some(({ sql }) => sql.includes("FOR UPDATE")));
});

test("rechaza el cierre repetido y deja independientes otros semestres", async () => {
    await semesterModel.closeSemester({
        semester: "S1 2026",
        adminUserId: 7,
        adminName: "Admin Pulso"
    });
    await assert.rejects(
        semesterModel.closeSemester({
            semester: "S1 2026",
            adminUserId: 8,
            adminName: "Otro admin"
        }),
        { statusCode: 409 }
    );

    const otherSemester = await semesterModel.getSemesterState("S2 2026");
    assert.equal(otherSemester.status, "OPEN");
    assert.equal(auditEntries.length, 1);
});

test("reabre únicamente con transición válida y conserva datos del último cierre", async () => {
    await semesterModel.closeSemester({
        semester: "S1 2026",
        adminUserId: 7,
        adminName: "Admin Pulso"
    });
    const closedAt = semesterStates.get("S1 2026").closedAt;

    const state = await semesterModel.reopenSemester({
        semester: "S1 2026",
        adminUserId: 7,
        adminName: "Admin Pulso",
        justification: "Corrección autorizada"
    });

    assert.equal(state.status, "OPEN");
    assert.equal(state.closedAt, closedAt);
    assert.equal(auditEntries.length, 2);
    assert.deepEqual(auditEntries[1], [
        "S1 2026", 7, "Admin Pulso", "Corrección autorizada", 8
    ]);
    await assert.rejects(
        semesterModel.reopenSemester({
            semester: "S1 2026",
            adminUserId: 7,
            adminName: "Admin Pulso",
            justification: "No corresponde"
        }),
        { statusCode: 409 }
    );
});

test("revierte la transacción si falla la escritura de auditoría", async () => {
    let committed = false;
    let rolledBack = false;
    const defaultGetConnection = dbMock.getConnection;
    dbMock.getConnection = async () => {
        const connection = await defaultGetConnection();
        connection.commit = async () => {
            committed = true;
        };
        connection.rollback = async () => {
            rolledBack = true;
        };
        return connection;
    };
    failAuditInsert = true;

    try {
        await assert.rejects(
            semesterModel.closeSemester({
                semester: "S1 2026",
                adminUserId: 7,
                adminName: "Admin Pulso"
            }),
            /Simulated audit write failure/
        );
    } finally {
        dbMock.getConnection = defaultGetConnection;
        failAuditInsert = false;
    }
    assert.equal(committed, false);
    assert.equal(rolledBack, true);
});

test("la importación toma el bloqueo del semestre y aborta si está cerrado", async () => {
    semesterStates.set("S1 2026", {
        status: "CLOSED",
        closedAt: null,
        closedById: null,
        closedByName: null
    });
    let rolledBack = false;
    const defaultGetConnection = dbMock.getConnection;
    dbMock.getConnection = async () => {
        const connection = await defaultGetConnection();
        connection.rollback = async () => {
            rolledBack = true;
        };
        return connection;
    };

    try {
        await assert.rejects(
            surveyModel.importSurveyFile({
                semester: "S1 2026",
                fileName: "encuestas.xlsx",
                fileSha256: "hash",
                questions: [],
                respondents: []
            }),
            { statusCode: 423 }
        );
    } finally {
        dbMock.getConnection = defaultGetConnection;
    }
    assert.equal(rolledBack, true);
    assert.equal(
        executedStatements.some(({ sql }) => sql.startsWith("INSERT INTO privatesectorSurveyImports")),
        false
    );
});

test("los endpoints de control rechazan acceso anónimo y limitan acciones a ADMIN", async (t) => {
    const app = express();
    app.use("/pulsoApi/private-sector", routes);
    const server = createServer(app);
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    t.after(() => new Promise((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
    }));

    const response = await fetch(
        `http://127.0.0.1:${server.address().port}/pulsoApi/private-sector/survey-semesters`
    );
    assert.equal(response.status, 401);

    const adminOnly = requireRole("ADMIN");
    for (const role of ["ADMIN"]) {
        let nextCalled = false;
        adminOnly({ user: { role } }, {}, () => {
            nextCalled = true;
        });
        assert.equal(nextCalled, true);
    }
    for (const role of ["SUPERVISOR", "SURVEYOR"]) {
        let statusCode;
        adminOnly(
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
            () => assert.fail("Un rol no administrador no debe continuar.")
        );
        assert.equal(statusCode, 403);
    }
});

test("la reapertura exige justificación", async () => {
    const controller = require("../controllers/privateSectorSurveySemesterController");
    let statusCode;
    let body;

    await controller.reopenSemester(
        {
            params: { semester: "S1 2026" },
            body: {},
            user: { id: 7, role: "ADMIN" }
        },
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
    assert.match(body.message, /justificación/i);
});
