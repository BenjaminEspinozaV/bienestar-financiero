const getFinancialIndicators = async (req, res) => {
    try {

        const bcbResponse = await fetch(
            "https://apibcb.cucu.bo/api/v1/tc"
        );

        if (!bcbResponse.ok) {
            throw new Error(`Error API BCB: ${bcbResponse.status}`);
        }

        const bcbData = await bcbResponse.json();

        const worldBankResponse = await fetch(
            "https://api.worldbank.org/v2/country/BOL/indicator/FX.OWN.TOTL.ZS?format=json"
        );

        if (!worldBankResponse.ok) {
            throw new Error(
                `Error API Banco Mundial: ${worldBankResponse.status}`
            );
        }

        const worldBankData = await worldBankResponse.json();

        const findexData = worldBankData[1].find(
            (record) => record.value !== null
        );

        const lendingResponse = await fetch(
            "https://api.worldbank.org/v2/country/BOL/indicator/FR.INR.LEND?format=json"
        );

        if (!lendingResponse.ok) {
            throw new Error(
                `Error API Banco Mundial tasa activa: ${lendingResponse.status}`
            );
        }

        const lendingData = await lendingResponse.json();

        const lendingRate = lendingData[1].find(
            (record) => record.value !== null
        );

        res.json({
            tipoCambio: bcbData.tc_oficial,
            inflacion: bcbData.inflacion,
            findex: findexData,
            tasaActiva: lendingRate
        });

    } catch (error) {
        console.error("Error al obtener indicadores:", error);

        res.status(500).json({
            message: "No se pudieron obtener los indicadores financieros"
        });
    }
};

module.exports = {
    getFinancialIndicators
};