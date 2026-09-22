const privateSectorModel =
    require("../models/privateSector");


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


module.exports = {
    getDashboard
};