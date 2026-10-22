const privateSectorModel =
    require("../models/privateSector");

const excelService =
require("../services/excelService");

const csvService =
require("../services/csvService");
const privateSectorSurveyModel =
    require("../models/privateSectorSurvey");
const {
    SurveyValidationError,
    parseSurveyWorkbook
} = require("../services/privateSectorSurveyParser");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

async function getFileSha256(filePath) {
    const content = await fs.promises.readFile(filePath);
    return crypto.createHash("sha256").update(content).digest("hex");
}

function toNumber(value) {

    const number = Number(value);

    return Number.isFinite(number)
        ? number
        : 0;
}


function getPercentage(
    count,
    total
) {

    const countNumber =
        toNumber(count);

    const totalNumber =
        toNumber(total);

    if (totalNumber <= 0) {

        return 0;
    }

    return Number(
        (
            countNumber
            /
            totalNumber
            *
            100
        ).toFixed(1)
    );
}


function groupMacroExpectations(
    rows
) {

    const result = {

        pib: [],

        inflation: [],

        exchangeRate: []

    };


    rows.forEach((row) => {

        const item = {

            id: row.id,

            name: row.name,

            count:
                toNumber(row.count)
        };


        /*
            Pregunta 1 = PIB
        */

        if (
            Number(
                row.questionNumber
            ) === 1
        ) {

            result.pib.push(item);
        }


        /*
            Pregunta 2 = Inflación
        */

        if (
            Number(
                row.questionNumber
            ) === 2
        ) {

            result.inflation.push(item);
        }


        /*
            Pregunta 3 = Tipo de cambio
        */

        if (
            Number(
                row.questionNumber
            ) === 3
        ) {

            result.exchangeRate.push(
                item
            );
        }

    });

    Object.values(result).forEach((items) => {
        const total = items.reduce(
            (sum, item) => sum + item.count,
            0
        );

        items.forEach((item) => {
            item.percentage = getPercentage(item.count, total);
        });
    });

    return result;
}


function getMainResponse(items) {

    if (
        !items
        ||
        items.length === 0
    ) {
        return null;
    }


    return items.reduce(
        (
            currentMax,
            currentItem
        ) => {

            if (
                currentItem.count
                >
                currentMax.count
            ) {

                return currentItem;
            }

            return currentMax;
        },
        items[0]
    );
}


function getIceComparison(
    history,
    currentId,
    currentIce
) {

    const currentIndex =
        history.findIndex(
            (item) =>
                Number(item.id)
                ===
                Number(currentId)
        );


    /*
        Si solo tenemos un periodo,
        todavía no podemos comparar.
    */

    if (currentIndex <= 0) {

        return {

            variation: null,

            trend:
                "Sin comparación"

        };
    }


    const previous =
        history[
            currentIndex - 1
        ];


    const variation =
        Number(
            (
                toNumber(currentIce)
                -
                toNumber(previous.ICE)
            ).toFixed(2)
        );


    let trend =
        "Sin variación";


    if (variation > 0) {

        trend =
            "Creciente";

    } else if (
        variation < 0
    ) {

        trend =
            "Decreciente";
    }


    return {

        variation,

        trend
    };
}

function getInvestmentCounts(rows, companyCount, positiveCount) {
    const manualCounts = {
        Favorable: 0,
        Neutral: 0,
        Desfavorable: 0
    };
    const categories = new Map([
        ["favorable", "Favorable"],
        ["neutral", "Neutral"],
        ["desfavorable", "Desfavorable"]
    ]);

    rows.forEach((row) => {
        if (Number(row.questionNumber) !== 0) {
            return;
        }

        const category = String(row.name || "")
            .trim()
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
        const label = categories.get(category);

        if (label) {
            manualCounts[label] += toNumber(row.count);
        }
    });

    const manualCompanyCount = Object.values(manualCounts)
        .reduce((total, count) => total + count, 0);
    const investmentCompanyCount = Math.max(
        0,
        toNumber(companyCount) - manualCompanyCount
    );
    const binaryPositiveCount = Math.max(
        0,
        toNumber(positiveCount) - manualCounts.Favorable
    );

    return {
        manualCounts,
        manualCompanyCount,
        investmentCompanyCount,
        positiveCount: binaryPositiveCount,
        negativeCount: Math.max(
            0,
            investmentCompanyCount - binaryPositiveCount
        )
    };
}


async function getDashboard(
    req,
    res
) {

    try {

        const semester =
            req.query.semester
            ||
            null;


        /*
            1. Obtener periodos
        */

        const periods =
            await privateSectorModel
                .getPeriods();


        /*
            Todavía no hay datos
        */

        if (
            periods.length === 0
        ) {

            return res.json({

                periods: [],

                summary: null,

                macro: {

                    pib: [],

                    inflation: [],

                    exchangeRate: []
                },

                macroSummary: {

                    pib: null,

                    inflation: null,

                    exchangeRate: null
                },

                investment: [],

                barriers: [],

                iceHistory: [],

                comparison: {

                    variation: null,

                    trend:
                        "Sin comparación"
                }

            });

        }


        /*
            2. Obtener periodo seleccionado

            Si no llega semester,
            busca automáticamente
            el último registro.
        */

        const selected =
            await privateSectorModel
                .getPrivateSectorBySemester(
                    semester
                );


        if (!selected) {

            return res
                .status(404)
                .json({

                    message:
                        "No existen datos para el periodo seleccionado"

                });
        }


        /*
            3. Obtener datos relacionados
        */

        const [
            macroRows,
            barrierRows,
            historyRows,
            previousSelected

        ] = await Promise.all([

            privateSectorModel
                .getMacroExpectations(
                    selected.id
                ),

            privateSectorModel
                .getEconomicBarriers(
                    selected.id
                ),

            privateSectorModel
                .getIceHistory(),

            privateSectorModel
                .getPreviousPrivateSector(
                    selected.semester
                )

        ]);


        const companyCount =
            toNumber(
                selected.companyCount
            );


        const investmentCounts = getInvestmentCounts(
            macroRows,
            companyCount,
            selected.positiveCount
        );
        const {
            manualCounts,
            manualCompanyCount,
            investmentCompanyCount,
            positiveCount: binaryPositiveCount,
            negativeCount: binaryNegativeCount
        } = investmentCounts;
        const positiveCount = toNumber(selected.positiveCount);
        const negativeCount = Math.max(companyCount - positiveCount, 0);


        /*
            Propensión a invertir
        */

        const investmentPercentage =
            getPercentage(
                positiveCount,
                companyCount
            );
        const binaryInvestmentPercentage =
            getPercentage(
                binaryPositiveCount,
                investmentCompanyCount
            );


        /*
            Agrupar preguntas
        */

        const macro =
            groupMacroExpectations(
                macroRows
            );


        /*
            Obtener respuesta principal
            de cada pregunta
        */

        const macroSummary = {

            pib:
                getMainResponse(
                    macro.pib
                ),

            inflation:
                getMainResponse(
                    macro.inflation
                ),

            exchangeRate:
                getMainResponse(
                    macro.exchangeRate
                )

        };

        let previousComparison = null;
        if (previousSelected) {
            const previousMacroRows =
                await privateSectorModel.getMacroExpectations(
                    previousSelected.id
                );
            const previousMacro =
                groupMacroExpectations(previousMacroRows);
            const previousInvestmentCounts = getInvestmentCounts(
                previousMacroRows,
                previousSelected.companyCount,
                previousSelected.positiveCount
            );
            const previousCompanyCount =
                toNumber(previousSelected.companyCount);

            previousComparison = {
                semester: previousSelected.semester,
                ice: previousSelected.ICE === null
                    || previousSelected.ICE === undefined
                    ? null
                    : toNumber(previousSelected.ICE),
                investmentPercentage: previousCompanyCount > 0
                    ? getPercentage(
                        previousSelected.positiveCount,
                        previousCompanyCount
                    )
                    : null,
                binaryInvestmentPercentage:
                    previousInvestmentCounts.investmentCompanyCount > 0
                        ? getPercentage(
                            previousInvestmentCounts.positiveCount,
                            previousInvestmentCounts.investmentCompanyCount
                        )
                        : null,
                macroSummary: {
                    pib: getMainResponse(previousMacro.pib),
                    inflation: getMainResponse(previousMacro.inflation),
                    exchangeRate: getMainResponse(previousMacro.exchangeRate)
                }
            };
        }


        /*
            Barreras
        */

        const barriers =
            barrierRows.map(
                (item) => ({

                    id: item.id,

                    name:
                        item.name,

                    count:
                        toNumber(
                            item.count
                        ),

                    percentage:
                        getPercentage(
                            item.count,
                            companyCount
                        )
                })
            );


        /*
            Histórico del ICE
        */

        const iceHistory =
            historyRows.map(
                (item) => ({

                    id:
                        item.id,

                    semester:
                        item.semester,

                    value:
                        toNumber(
                            item.ICE
                        ),

                    uploadDate:
                        item.uploadDate
                })
            );


        /*
            Comparación contra
            el periodo anterior
        */

        const comparison =
            getIceComparison(
                historyRows,
                selected.id,
                selected.ICE
            );


        /*
            4. Respuesta final
        */

        res.json({

            periods:
                periods.map(
                    (item) => ({

                        id:
                            item.id,

                        semester:
                            item.semester,

                        uploadDate:
                            item.uploadDate
                    })
                ),


            summary: {

                id:
                    selected.id,

                semester:
                    selected.semester,

                companyCount,

                ice:
                    toNumber(
                        selected.ICE
                    ),

                positiveCount,

                negativeCount,

                binaryPositiveCount,

                binaryNegativeCount,

                binaryInvestmentCompanyCount: investmentCompanyCount,

                binaryInvestmentPercentage,

                manualInvestmentCompanyCount: manualCompanyCount,

                investmentPercentage,

                uploadBy:
                    selected.uploadBy,

                uploadDate:
                    selected.uploadDate,

                fileId:
                    selected.file_id
            },


            macro,


            macroSummary,


            investment: [

                {

                    name: "Sí",

                    count:
                        positiveCount,

                    percentage:
                        investmentPercentage
                },

                {

                    name: "No",

                    count:
                        negativeCount,

                    percentage:
                        getPercentage(
                            negativeCount,
                            companyCount
                        )
                }

            ],

            binaryInvestment: [
                {
                    name: "Sí",
                    count: binaryPositiveCount,
                    percentage: binaryInvestmentPercentage
                },
                {
                    name: "No",
                    count: binaryNegativeCount,
                    percentage: getPercentage(
                        binaryNegativeCount,
                        investmentCompanyCount
                    )
                }
            ],

            manualInvestment: Object.entries(manualCounts).map(
                ([name, count]) => ({
                    name,
                    count,
                    percentage: getPercentage(count, manualCompanyCount)
                })
            ),


            barriers,

            iceHistory,


            comparison,

            previousComparison

        });


    } catch (error) {

        console.error(
            "Error dashboard Sector Privado:",
            error
        );


        res
            .status(500)
            .json({

                message:
                    "Error al obtener los datos del Sector Privado"

            });

    }

}

async function createManual(
    req,
    res
){


    try {
        const data = req.body;
        const percentageFields = [
            "favorable",
            "neutral",
            "desfavorable",
            "pib",
            "inflacion",
            "tipoCambio",
            "empleo"
        ];
        const percentages = {};
        const totalCompanies = Number(data.companyCount);

        if (
            data.companyCount === undefined
            || data.companyCount === null
            || String(data.companyCount).trim() === ""
            || !Number.isInteger(totalCompanies)
            || totalCompanies <= 0
        ) {
            const error = new Error("La cantidad total de empresas debe ser un entero mayor que cero");
            error.statusCode = 400;
            throw error;
        }

        for (const field of percentageFields) {
            const value = Number(data[field]);
            if (
                data[field] === undefined
                || data[field] === null
                || data[field] === ""
                || String(data[field]).trim() === ""
                || !Number.isFinite(value)
                || value < 0
                || value > 100
            ) {
                const error = new Error(`${field} debe ser un número entre 0 y 100`);
                error.statusCode = 400;
                throw error;
            }
            percentages[field] = value;
        }

        const propensityTotal =
            percentages.favorable
            + percentages.neutral
            + percentages.desfavorable;
        if (Math.abs(propensityTotal - 100) > 0.0100001) {
            const error = new Error("Los porcentajes de Propensión a invertir deben sumar 100%");
            error.statusCode = 400;
            throw error;
        }

        if (!Array.isArray(data.barriers) || data.barriers.length !== 3
            || data.barriers.some((barrier) => !barrier.name?.trim())) {
            const error = new Error("Se deben ingresar las tres barreras al comercio");
            error.statusCode = 400;
            throw error;
        }

        const companyCount =
            percentages.favorable
            + percentages.neutral
            + percentages.desfavorable;
        const favorableCount = Math.round(
            totalCompanies * percentages.favorable / 100
        );
        const neutralCount = Math.min(
            totalCompanies - favorableCount,
            Math.round(totalCompanies * percentages.neutral / 100)
        );
        const macroCount = (percentage) => Math.round(
            totalCompanies * percentage / 100
        );

        const propensityScore = (
            (percentages.favorable + percentages.neutral * 0.5)
            / companyCount
        ) * 100;
        const macroScore = (
            percentages.pib
            + percentages.inflacion
            + percentages.tipoCambio
            + percentages.empleo
        ) / 4;
        const ice = Number(
            ((propensityScore * 35 + macroScore * 40) / 75).toFixed(2)
        );

        const result = await privateSectorModel.mergeDataset({
            semester: data.semester,
            companyCount: totalCompanies,
            ICE: ice,
            positiveCount: Math.round(
                totalCompanies * percentages.favorable / 100
            ),
            uploadBy: req.user.id,
            mode: "append",
            macro: [
                { name: "Favorable", count: favorableCount, questionNumber: 0 },
                { name: "Neutral", count: neutralCount, questionNumber: 0 },
                {
                    name: "Desfavorable",
                    count: totalCompanies - favorableCount - neutralCount,
                    questionNumber: 0
                },
                ...[
                    [percentages.pib, 1],
                    [percentages.inflacion, 2],
                    [percentages.tipoCambio, 3],
                    [percentages.empleo, 4]
                ].flatMap(([percentage, questionNumber]) => {
                    const optimisticCount = macroCount(percentage);
                    return [
                        {
                            name: "Empresas optimistas",
                            count: optimisticCount,
                            questionNumber
                        },
                        {
                            name: "Resto de respuestas",
                            count: totalCompanies - optimisticCount,
                            questionNumber
                        }
                    ];
                })
            ],
            barriers: data.barriers
        });

        res.json({
            message: result.mode === "replace"
                ? `Datos de ${result.semester} reemplazados correctamente`
                : `Datos de ${result.semester} complementados correctamente`,
            id: result.id
        });



    }

    catch(error){


        console.log(error);


        res.status(error.statusCode || 500).json({
            message: error.statusCode ? error.message : "Error al guardar información"
        });


    }


}

async function uploadExcel(req,res){


    try{


        if(!req.file){

            return res.status(400).json({

                message:
                "No se recibió archivo"

            });

        }

        const excelData =
        excelService.processExcel(
            req.file.path
        );
        const fileSha256 = await getFileSha256(req.file.path);



        console.log(
            excelData
        );



        const result = await privateSectorModel.mergeDataset({
            semester: req.body.semester,
            companyCount: excelData.companyCount,
            ICE: 60,
            positiveCount: excelData.positiveCount,
            uploadBy: req.user.id,
            mode: "append",
            file: {
                URL: req.file.path,
                name: req.file.originalname,
                type: "EXCEL",
                sha256: fileSha256
            },
            macro: excelData.macro,
            barriers: Object.entries(excelData.barriers)
                .map(([name, count]) => ({ name, count }))
        });

        res.json({
            message: result.mode === "replace"
                ? `Datos de ${result.semester} reemplazados correctamente`
                : `Datos de ${result.semester} complementados correctamente`,
            id: result.id
        });



    }


    catch(error){


        console.log(error);


        res.status(error.statusCode || 500).json({
            message: error.statusCode ? error.message : "Error cargando Excel"
        });


    }


}

async function uploadCSV(req,res){


    try{


        if(!req.file){

            
            return res.status(400).json({

                message:"No se recibió archivo"

            });

        }

        const rows =
        await csvService.readCSV(
            req.file.path
        );
        const fileSha256 = await getFileSha256(req.file.path);

        const macro = rows
            .filter((row) => row.tipo === "macro")
            .map((row) => ({
                name: row.nombre,
                count: Number(row.cantidad),
                questionNumber: Number(row.pregunta)
            }));
        const barriers = rows
            .filter((row) => row.tipo === "barrier")
            .map((row) => ({
                name: row.nombre,
                count: Number(row.cantidad)
            }));
        const questionTotals = macro.reduce((totals, item) => {
            totals[item.questionNumber] =
                (totals[item.questionNumber] || 0) + item.count;
            return totals;
        }, {});
        const companyCount = Math.max(0, ...Object.values(questionTotals));

        const result = await privateSectorModel.mergeDataset({
            semester: req.body.semester,
            companyCount,
            ICE: 60,
            positiveCount: 0,
            uploadBy: req.user.id,
            mode: "append",
            file: {
                URL: req.file.path,
                name: req.file.originalname,
                type: "CSV",
                sha256: fileSha256
            },
            macro,
            barriers
        });

        res.json({
            message: result.mode === "replace"
                ? `Datos de ${result.semester} reemplazados correctamente`
                : `Datos de ${result.semester} complementados correctamente`,
            id: result.id
        });


    }


    catch(error){


        console.log(error);


        res.status(error.statusCode || 500).json({
            message: error.statusCode ? error.message : "Error cargando CSV"
        });


    }


}

async function downloadTemplate(req, res) {
    const templatePath = path.resolve(
        __dirname,
        "../templates/Plantilla_Sector_Privado_Exportador.xlsx"
    );

    try {
        const buffer = await fs.promises.readFile(templatePath);
        res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );
        res.setHeader(
            "Content-Disposition",
            'attachment; filename="Plantilla_Sector_Privado_Exportador.xlsx"'
        );
        return res.send(buffer);
    } catch (error) {
        console.error("Error descargando la plantilla de Sector Privado:", error);
        return res.status(500).json({
            message: "No se pudo descargar la plantilla oficial de Sector Privado."
        });
    }
}

async function downloadSurveyTemplate(req, res) {
    const templatePath = path.resolve(
        __dirname,
        "../templates/Plantilla_Encuesta_Sector_Privado.xlsx"
    );

    try {
        const buffer = await fs.promises.readFile(templatePath);
        res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );
        res.setHeader(
            "Content-Disposition",
            'attachment; filename="Plantilla_Encuesta_Sector_Privado.xlsx"'
        );
        return res.send(buffer);
    } catch (error) {
        console.error("Error descargando la plantilla de encuesta:", error);
        return res.status(500).json({
            message: "No se pudo descargar la plantilla de encuesta."
        });
    }
}

async function uploadSurvey(req, res) {
    if (!req.file || !req.file.buffer) {
        return res.status(400).json({
            message: "Selecciona un archivo Excel XLSX para importar."
        });
    }

    const semester = String(req.body.semester || "").trim().toUpperCase().replace(/\s+/g, " ");
    if (!/^S[12] \d{4}$/.test(semester)) {
        return res.status(400).json({
            message: "El semestre debe tener el formato S1 2026 o S2 2026."
        });
    }

    const fileName = path.win32.basename(
        path.posix.basename(String(req.file.originalname || "").trim())
    );
    if (!fileName || Buffer.byteLength(fileName, "utf8") > 255) {
        return res.status(400).json({
            message: "El nombre del archivo está vacío o supera 255 bytes."
        });
    }
    if (path.extname(fileName).toLowerCase() !== ".xlsx") {
        return res.status(400).json({
            message: "Para esta importación selecciona un archivo .xlsx."
        });
    }

    try {
        const parsed = parseSurveyWorkbook(req.file.buffer);
        const fileSha256 = crypto
            .createHash("sha256")
            .update(req.file.buffer)
            .digest("hex");
        const result = await privateSectorSurveyModel.importSurveyFile({
            semester,
            fileName,
            fileSha256,
            questions: parsed.questions,
            respondents: parsed.respondents
        });

        return res.status(201).json({
            message: `Importación exitosa: ${result.respondentCount} empresas encuestadas y ${result.answerCount} respuestas registradas.`,
            respondentCount: result.respondentCount,
            answerCount: result.answerCount,
            semester: result.semester
        });
    } catch (error) {
        if (error instanceof SurveyValidationError) {
            return res.status(error.statusCode).json({
                message: error.message,
                errors: error.errors
            });
        }

        if (error.statusCode) {
            return res.status(error.statusCode).json({
                message: error.message
            });
        }

        console.error("Error importando encuestas del Sector Privado:", error);
        return res.status(500).json({
            message: "No se pudo completar la importación de encuestas. No se guardó información."
        });
    }
}

async function getHistory(req,res){

    try{

        const data =
        await privateSectorModel.getUploadHistory();


        res.json(data);


    }catch(error){

        console.log(error);

        res.status(500).json({

            message:"Error obteniendo historial"

        });

    }

}

module.exports = {
    getDashboard,
    createManual,
    uploadExcel,
    uploadCSV,
    downloadTemplate,
    downloadSurveyTemplate,
    uploadSurvey,
    getHistory
};