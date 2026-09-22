const privateSectorModel =
    require("../models/privateSector");

const excelService =
require("../services/excelService");

const csvService =
require("../services/csvService");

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
    rows,
    companyCount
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
                toNumber(row.count),

            percentage:
                getPercentage(
                    row.count,
                    companyCount
                )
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


    return result;
}


function getMainResponse(items) {

    if (
        !items
        ||
        items.length === 0
    ) {

        return {

            name: "Sin datos",

            count: 0,

            percentage: 0
        };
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
            historyRows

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
                .getIceHistory()

        ]);


        const companyCount =
            toNumber(
                selected.companyCount
            );


        const positiveCount =
            toNumber(
                selected.positiveCount
            );


        const negativeCount =
            Math.max(
                companyCount
                -
                positiveCount,
                0
            );


        /*
            Propensión a invertir
        */

        const investmentPercentage =
            getPercentage(
                positiveCount,
                companyCount
            );


        /*
            Agrupar preguntas
        */

        const macro =
            groupMacroExpectations(
                macroRows,
                companyCount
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


            barriers,


            iceHistory,


            comparison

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



        const privateSectorId =
            await privateSectorModel
            .createPrivateSector({

                semester:
                data.semester,


                companyCount:
                data.companyCount,


                ICE:
                data.ICE,


                positiveCount:
                data.positiveCount,


                uploadBy:
                data.uploadBy

            });




        await privateSectorModel
        .createMacroExpectation({

            name:
            "PIB",

            count:
            data.pib,

            questionNumber:
            1,

            privateSectorId

        });





        await privateSectorModel
        .createMacroExpectation({

            name:
            "Inflación",

            count:
            data.inflacion,

            questionNumber:
            2,

            privateSectorId

        });






        await privateSectorModel
        .createMacroExpectation({

            name:
            "Tipo de cambio",

            count:
            data.tipoCambio,

            questionNumber:
            3,

            privateSectorId

        });







        await privateSectorModel
        .createEconomicBarrier({

            name:
            data.barrier1,

            count:
            1,

            privateSectorId

        });



        await privateSectorModel
        .createEconomicBarrier({

            name:
            data.barrier2,

            count:
            1,

            privateSectorId

        });



        await privateSectorModel
        .createEconomicBarrier({

            name:
            data.barrier3,

            count:
            1,

            privateSectorId

        });





        res.json({

            message:
            "Datos guardados correctamente",

            id:
            privateSectorId

        });



    }

    catch(error){


        console.log(error);


        res.status(500).json({

            message:
            "Error al guardar información"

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

        const fileId =
        await privateSectorModel.createFile({

            URL:
            req.file.path,

            name:
            req.file.originalname,

            type:
            "EXCEL"

        });

        const excelData =
        excelService.processExcel(
            req.file.path
        );



        console.log(
            excelData
        );



        const privateSectorId =
        await privateSectorModel.createPrivateSector({

            semester:
            "S2 2026",


            companyCount:
            41,


            ICE:
            60,


            positiveCount:
            excelData.positiveCount,


            uploadBy:
            5,

            file_id:fileId

        });





        // GUARDAR EXPECTATIVAS MACRO


        for(
            const item of excelData.macro
        ){


            await privateSectorModel
            .createMacroExpectation({

                name:
                item.name,


                count:
                item.count,


                questionNumber:
                item.questionNumber,


                privateSectorId

            });


        }





        // GUARDAR BARRERAS


        for(
            const barrier in excelData.barriers
        ){


            await privateSectorModel
            .createEconomicBarrier({

                name:
                barrier,


                count:
                excelData.barriers[barrier],


                privateSectorId

            });


        }





        res.json({

            message:
            "Excel cargado correctamente",


            id:
            privateSectorId

        });



    }


    catch(error){


        console.log(error);


        res.status(500).json({

            message:
            "Error cargando Excel"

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

        const fileId =

        await privateSectorModel.createFile({

            URL:
            req.file.path,

            name:
            req.file.originalname,

            type:
            "CSV"

        });


        const rows =
        await csvService.readCSV(
            req.file.path
        );



        console.log(rows);



        let privateSectorId =

        await privateSectorModel.createPrivateSector({

            semester:"S2 2026",

            companyCount:41,

            ICE:60,

            positiveCount:0,

            uploadBy:5

        });





        for(const row of rows){


            if(row.tipo === "macro"){


                await privateSectorModel
                .createMacroExpectation({

                    name:row.nombre,

                    count:Number(row.cantidad),

                    questionNumber:
                    Number(row.pregunta),

                    privateSectorId

                });


            }



            if(row.tipo === "barrier"){


                await privateSectorModel
                .createEconomicBarrier({

                    name:row.nombre,

                    count:Number(row.cantidad),

                    privateSectorId

                });


            }


        }




        res.json({

            message:
            "CSV cargado correctamente",

            id:
            privateSectorId

        });


    }


    catch(error){


        console.log(error);


        res.status(500).json({

            message:
            "Error cargando CSV"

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
    getHistory
};