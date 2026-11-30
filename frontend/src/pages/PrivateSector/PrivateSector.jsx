import React, {
    useEffect,
    useMemo,
    useState
} from "react";


import {
    LineChart,
    Line,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer
} from "recharts";


import Header
    from "../../components/Header";

import Footer
    from "../../components/Footer";


import {
    getPrivateSectorDashboard
} from "../../services/privateSectorService";

import PrivateSectorSurveyResults
    from "./PrivateSectorSurveyResults";

import "./PrivateSector.css";



function formatNumber(
    value,
    decimals = 1
) {

    const number =
        Number(value);


    if (
        !Number.isFinite(number)
    ) {

        return "0.0";
    }


    return number.toFixed(
        decimals
    );
}



function formatVariation(
    value
) {

    if (
        value === null
        ||
        value === undefined
    ) {

        return "Sin dato anterior";
    }


    const number =
        Number(value);


    const sign =
        number > 0
            ? "+"
            : "";


    return `${sign}${number.toFixed(2)} pts`;
}

function getKpiVariation(
    currentValue,
    previousValue,
    previousSemester,
    unit = "",
    reverse = false
) {
    if (!previousSemester) {
        return {
            text: "Sin periodo anterior",
            tone: "neutral"
        };
    }

    const hasValidValue = (value) => (
        value !== null
        && value !== undefined
        && value !== ""
        && Number.isFinite(Number(value))
    );

    if (!hasValidValue(currentValue) || !hasValidValue(previousValue)) {
        return {
            text: "Sin comparación disponible",
            tone: "neutral"
        };
    }

    const difference = Number(currentValue) - Number(previousValue);
    const direction = difference > 0 ? "↑" : difference < 0 ? "↓" : "→";
    const sign = difference > 0 ? "+" : "";
    const tone = difference === 0
        ? "neutral"
        : (reverse ? difference < 0 : difference > 0)
            ? "positive"
            : "negative";
    const unitLabel = unit ? ` ${unit}` : "";

    return {
        text: `${direction} ${sign}${difference.toFixed(1)}${unitLabel} vs ${previousSemester}`,
        tone
    };
}



function CustomTooltip({
    active,
    payload,
    label,
    type = "count"
}) {

    if (
        !active
        ||
        !payload
        ||
        payload.length === 0
    ) {

        return null;
    }


    const item =
        payload[0].payload;


    return (

        <div
            className="private-sector-tooltip"
        >

            <strong>
                {
                    label
                    ||
                    item.name
                    ||
                    item.semester
                }
            </strong>


            {
                type === "ice"

                    ?

                    (
                        <span>
                            {
                                formatNumber(
                                    item.value,
                                    2
                                )
                            } pts
                        </span>
                    )

                    :

                    (
                        <>

                            <span>
                                {item.count} empresas
                            </span>


                            {
                                item.percentage
                                !==
                                undefined
                                &&
                                (
                                    <small>
                                        {
                                            formatNumber(
                                                item.percentage,
                                                1
                                            )
                                        }%
                                    </small>
                                )
                            }

                        </>
                    )
            }

        </div>

    );
}



function EmptyChart({
    message
}) {

    return (

        <div
            className="private-sector-empty-chart"
        >

            {message}

        </div>

    );
}

function PrivateSector() {

    /*
        Tab principal
    */

    const [
        tab,
        setTab
    ] = useState("ice");


    /*
        Subtab de expectativas
    */

    const [
        macroTab,
        setMacroTab
    ] = useState("pib");


    /*
        Semestre seleccionado
    */

    const [
        selectedSemester,
        setSelectedSemester
    ] = useState("");


    /*
        Información de la API
    */

    const [
        data,
        setData
    ] = useState(null);


    const [
        loading,
        setLoading
    ] = useState(true);


    const [
        error,
        setError
    ] = useState("");

    async function loadDashboard(
        semester = ""
    ) {

        try {

            setLoading(true);

            setError("");
            setData(null);


            const result =
                await getPrivateSectorDashboard(
                    semester
                );


            setData(result);


            if (
                result.summary
                ?.semester
            ) {

                setSelectedSemester(
                    String(
                        result.summary.semester
                    )
                );

            }


        } catch (err) {

            setError(

                err.message
                ||
                "No se pudo cargar la información"

            );


        } finally {

            setLoading(false);

        }

    }



    /*
        Carga inicial
    */

    useEffect(
        () => {

            loadDashboard();

        },
        []
    );



    /*
        Construcción dinámica
        de las cinco tarjetas
    */

    const cards =
        useMemo(
            () => {

                if (
                    !data?.summary
                ) {

                    return [];
                }


                const {
                    summary,
                    macroSummary
                } = data;
                const previous = data.previousComparison;
                const previousSemester = previous?.semester;


                return [

                    {
                        title:
                            "ICE · ÍNDICE DE CONFIANZA EMPRESARIAL",

                        value:
                            formatNumber(
                                summary.ice,
                                2
                            ),

                        unit:
                            "pts",

                        color:
                            "cyan",

                        detail:
                            `Periodo ${summary.semester}`,

                        variation: getKpiVariation(
                            summary.ice,
                            previous?.ice,
                            previousSemester
                        )
                    },


                    {
                        title:
                            "PROPENSIÓN A INVERTIR",

                        value:
                            summary.binaryInvestmentCompanyCount > 0
                                ? formatNumber(
                                    summary.binaryInvestmentPercentage,
                                    1
                                )
                                : "Sin datos",

                        unit:
                            summary.binaryInvestmentCompanyCount > 0 ? "%" : "",

                        color:
                            "green",

                        detail:
                            summary.binaryInvestmentCompanyCount > 0
                                ? `${summary.binaryPositiveCount} de ${summary.binaryInvestmentCompanyCount} respuestas binarias`
                                : "Sin respuestas binarias",

                        variation: summary.binaryInvestmentCompanyCount > 0
                            ? getKpiVariation(
                                summary.binaryInvestmentPercentage,
                                previous?.binaryInvestmentPercentage,
                                previousSemester,
                                "pp"
                            )
                            : null
                    },


                    {
                        title:
                            "EXPECTATIVA PIB",

                        value:
                            macroSummary?.pib
                                ? formatNumber(
                                    macroSummary.pib.percentage,
                                    1
                                )
                                : "Sin datos",

                        unit:
                            macroSummary?.pib ? "%" : "",

                        color:
                            "purple",

                        detail:
                            macroSummary
                                ?.pib
                                ?.name
                            ||
                            "Sin datos",

                        variation: getKpiVariation(
                            macroSummary?.pib?.percentage,
                            previous?.macroSummary?.pib?.percentage,
                            previousSemester,
                            "pp"
                        )
                    },


                    {
                        title:
                            "EXPECTATIVA INFLACIÓN",

                        value:
                            macroSummary?.inflation
                                ? formatNumber(
                                    macroSummary.inflation.percentage,
                                    1
                                )
                                : "Sin datos",

                        unit:
                            macroSummary?.inflation ? "%" : "",

                        color:
                            "yellow",

                        detail:
                            macroSummary
                                ?.inflation
                                ?.name
                            ||
                            "Sin datos",

                        variation: getKpiVariation(
                            macroSummary?.inflation?.percentage,
                            previous?.macroSummary?.inflation?.percentage,
                            previousSemester,
                            "pp",
                            true
                        )
                    },


                    {
                        title:
                            "EXPECTATIVA TIPO DE CAMBIO",

                        value:
                            macroSummary?.exchangeRate
                                ? formatNumber(
                                    macroSummary.exchangeRate.percentage,
                                    1
                                )
                                : "Sin datos",

                        unit:
                            macroSummary?.exchangeRate ? "%" : "",

                        color:
                            "white",

                        detail:
                            macroSummary
                                ?.exchangeRate
                                ?.name
                            ||
                            "Sin datos",

                        variation: getKpiVariation(
                            macroSummary?.exchangeRate?.percentage,
                            previous?.macroSummary?.exchangeRate?.percentage,
                            previousSemester,
                            "pp",
                            true
                        )
                    }

                ];

            },
            [data]
        );



    const macroOptions = [

        {
            key: "pib",
            label: "PIB"
        },

        {
            key: "inflation",
            label: "Inflación"
        },

        {
            key: "exchangeRate",
            label: "Tipo de cambio"
        }

    ];



    const currentMacroData =
        data
            ?.macro
            ?.[macroTab]
        ||
        [];


    /*
        La primera barrera
        viene ordenada por count DESC
    */

    const mainBarrier =
        data
            ?.barriers
            ?.[0]
        ||
        null;



    async function
    handleSemesterChange(
        event
    ) {

        const semester =
            event.target.value;


        setSelectedSemester(
            semester
        );


        await loadDashboard(
            semester
        );

    }



    /*
        Cargando
    */

    if (
        loading
        &&
        !data
    ) {

        return (

            <>

                <Header />


                <main
                    className="
                        private-sector-page
                        private-sector-state-page
                    "
                >

                    <div
                        className="private-sector-state-card"
                    >

                        <span
                            className="private-sector-loader"
                        />


                        <h2>
                            Cargando Sector Privado
                        </h2>


                        <p>
                            Consultando los indicadores
                            registrados en la base de datos.
                        </p>

                    </div>

                    <PrivateSectorSurveyResults />

                </main>


                <Footer />

            </>

        );

    }



    /*
        Error
    */

    if (
        error
        &&
        !data
    ) {

        return (

            <>

                <Header />


                <main
                    className="
                        private-sector-page
                        private-sector-state-page
                    "
                >

                    <div
                        className="private-sector-state-card"
                    >

                        <span
                            className="private-sector-state-label"
                        >
                            ERROR DE CONEXIÓN
                        </span>


                        <h2>
                            No se pudo cargar
                            el Sector Privado
                        </h2>


                        <p>
                            {error}
                        </p>


                        <button
                            type="button"
                            onClick={
                                () =>
                                    loadDashboard(selectedSemester)
                            }
                        >

                            Reintentar

                        </button>

                    </div>

                    <PrivateSectorSurveyResults />

                </main>


                <Footer />

            </>

        );

    }



    /*
        BD vacía
    */

    if (
        !data?.summary
    ) {

        return (

            <>

                <Header />


                <main
                    className="
                        private-sector-page
                        private-sector-state-page
                    "
                >

                    <div
                        className="private-sector-state-card"
                    >

                        <span
                            className="private-sector-state-label"
                        >
                            SECTOR PRIVADO
                        </span>


                        <h2>
                            Aún no existen datos cargados
                        </h2>


                        <p>
                            El dashboard se mostrará
                            cuando exista un periodo registrado.
                        </p>

                    </div>

                    <PrivateSectorSurveyResults
                        periods={data?.periods || []}
                    />

                </main>


                <Footer />

            </>

        );

    }



    return (

        <>

            <Header />


            <main
                className="private-sector-page"
            >


                {/* HERO */}

                <section
                    className="private-sector-hero"
                >

                    <div
                        className="private-sector-hero-left"
                    >

                        <p
                            className="private-sector-overline"
                        >
                            OBSERVATORIO · SECTOR PRIVADO
                        </p>


                        <h1>

                            Expectativas del Sector

                            <br />

                            Privado Exportador

                        </h1>


                        <p
                            className="private-sector-description"
                        >

                            Termómetro del sentimiento
                            empresarial boliviano:
                            propensión a invertir,
                            expectativas macroeconómicas
                            y percepción de barreras
                            al comercio exterior.

                        </p>

                    </div>



                    <div
                        className="private-sector-meta"
                    >


                        <div
                            className="private-sector-meta-row"
                        >

                            <span>
                                empresas exportadoras
                            </span>

                            <strong>
                                {
                                    data
                                        .summary
                                        .companyCount
                                }
                            </strong>

                        </div>



                        <div
                            className="private-sector-meta-row"
                        >

                            <span>
                                Encuesta semestral
                            </span>

                            <strong>
                                {
                                    data
                                        .summary
                                        .semester
                                }
                            </strong>

                        </div>



                        <div
                            className="private-sector-meta-row"
                        >

                            <span>
                                Cobertura
                            </span>

                            <strong>
                                Nacional
                            </strong>

                        </div>



                        <label
                            className="private-sector-period-filter"
                        >

                            <span>
                                PERIODO
                            </span>


                            <select
                                value={
                                    selectedSemester
                                }
                                onChange={
                                    handleSemesterChange
                                }
                                disabled={
                                    loading
                                }
                            >

                                {
                                    data
                                        .periods
                                        .map(
                                            (period) => (

                                                <option
                                                    key={
                                                        period.semester
                                                    }
                                                    value={
                                                        period.semester
                                                    }
                                                >

                                                    {
                                                        period.semester
                                                    }

                                                </option>

                                            )
                                        )
                                }

                            </select>

                        </label>

                    </div>

                </section>



                {/* ERROR PEQUEÑO */}

                {
                    error
                    &&
                    (
                        <div
                            className="private-sector-inline-error"
                        >
                            {error}
                        </div>
                    )
                }



                {/* KPI */}

                <section
                    className="private-sector-kpi-grid"
                >

                    {
                        cards.map(
                            (card) => (

                                <article
                                    className="private-sector-kpi-card"
                                    key={
                                        card.title
                                    }
                                >

                                    <h3>
                                        {card.title}
                                    </h3>


                                    <div
                                        className={
                                            `private-sector-kpi-value ${card.color}`
                                        }
                                    >

                                        {card.value}

                                        <span>
                                            {card.unit}
                                        </span>

                                    </div>

                                    <span
                                        className={`private-sector-kpi-variation ${card.variation.tone}`}
                                    >
                                        {card.variation.text}
                                    </span>

                                    <p>
                                        {card.detail}
                                    </p>

                                </article>

                            )
                        )
                    }

                </section>



                {/* DASHBOARD */}

                <section
                    className="private-sector-dashboard"
                >


                    <div
                        className="private-sector-tabs"
                    >


                        <button
                            type="button"
                            className={
                                tab === "ice"
                                    ? "active"
                                    : ""
                            }
                            onClick={
                                () =>
                                    setTab("ice")
                            }
                        >

                            ICE Histórico

                        </button>



                        <button
                            type="button"
                            className={
                                tab === "invest"
                                    ? "active"
                                    : ""
                            }
                            onClick={
                                () =>
                                    setTab("invest")
                            }
                        >

                            Propensión a Invertir

                        </button>



                        <button
                            type="button"
                            className={
                                tab === "macro"
                                    ? "active"
                                    : ""
                            }
                            onClick={
                                () =>
                                    setTab("macro")
                            }
                        >

                            Expectativas Macro

                        </button>



                        <button
                            type="button"
                            className={
                                tab === "barrier"
                                    ? "active"
                                    : ""
                            }
                            onClick={
                                () =>
                                    setTab("barrier")
                            }
                        >

                            Barreras al Comercio

                        </button>

                    </div>



                    <div
                        className="private-sector-chart-box"
                    >


                        {/* ICE */}

                        {
                            tab === "ice"
                            &&
                            (
                                <>

                                    <div
                                        className="private-sector-chart-heading"
                                    >

                                        <div>

                                            <span>
                                                ÍNDICE DE CONFIANZA EMPRESARIAL
                                            </span>

                                            <h2>
                                                ICE · Evolución por periodo
                                            </h2>

                                        </div>


                                        <p>
                                            Escala de 0 a 100 puntos.
                                        </p>

                                    </div>



                                    {
                                        data
                                            .iceHistory
                                            .length
                                        >
                                        0

                                        ?

                                        (

                                            <ResponsiveContainer
                                                width="100%"
                                                height={320}
                                            >

                                                <LineChart
                                                    data={
                                                        data
                                                            .iceHistory
                                                    }
                                                    margin={{
                                                        top: 20,
                                                        right: 20,
                                                        left: 0,
                                                        bottom: 5
                                                    }}
                                                >

                                                    <CartesianGrid
                                                        stroke="rgba(148,163,184,0.10)"
                                                        vertical={false}
                                                    />


                                                    <XAxis
                                                        dataKey="semester"
                                                        stroke="#70819f"
                                                        tickLine={false}
                                                        axisLine={false}
                                                    />


                                                    <YAxis
                                                        domain={[
                                                            0,
                                                            100
                                                        ]}
                                                        stroke="#70819f"
                                                        tickLine={false}
                                                        axisLine={false}
                                                    />


                                                    <Tooltip
                                                        content={
                                                            <CustomTooltip
                                                                type="ice"
                                                            />
                                                        }
                                                    />


                                                    <Line
                                                        type="monotone"
                                                        dataKey="value"
                                                        stroke="#22d3ee"
                                                        strokeWidth={3}
                                                        dot={{
                                                            r: 5,
                                                            fill: "#22d3ee"
                                                        }}
                                                        activeDot={{
                                                            r: 7
                                                        }}
                                                    />

                                                </LineChart>

                                            </ResponsiveContainer>

                                        )

                                        :

                                        (
                                            <EmptyChart
                                                message="No existe histórico del ICE."
                                            />
                                        )
                                    }



                                    <div
                                        className="private-sector-small-boxes"
                                    >

                                        <div>

                                            <span>
                                                Periodo actual
                                            </span>

                                            <strong>
                                                {
                                                    data
                                                        .summary
                                                        .semester
                                                }
                                            </strong>

                                        </div>


                                        <div>

                                            <span>
                                                ICE registrado
                                            </span>

                                            <strong>

                                                {
                                                    formatNumber(
                                                        data
                                                            .summary
                                                            .ice,
                                                        2
                                                    )
                                                } pts

                                            </strong>

                                        </div>


                                        <div>

                                            <span>
                                                Variación semestral
                                            </span>

                                            <strong>

                                                {
                                                    formatVariation(
                                                        data
                                                            .comparison
                                                            .variation
                                                    )
                                                }

                                            </strong>

                                        </div>


                                        <div>

                                            <span>
                                                Tendencia
                                            </span>

                                            <strong>
                                                {
                                                    data
                                                        .comparison
                                                        .trend
                                                }
                                            </strong>

                                        </div>

                                    </div>

                                </>
                            )
                        }



                        {/* INVERSIÓN */}

                        {
                            tab === "invest"
                            &&
                            (
                                <>

                                    <div
                                        className="private-sector-chart-heading"
                                    >

                                        <div>

                                            <span>
                                                PROPENSIÓN A INVERTIR
                                            </span>

                                            <h2>
                                                Empresas con intención de inversión
                                            </h2>

                                        </div>


                                        <p>
                                            {data.summary.binaryInvestmentCompanyCount > 0
                                                ? `${data.summary.binaryPositiveCount} de ${data.summary.binaryInvestmentCompanyCount} empresas respondieron afirmativamente.`
                                                : "No hay respuestas binarias de Excel para este periodo."}
                                        </p>

                                    </div>



                                    {
                                        data.summary.binaryInvestmentCompanyCount > 0
                                        ?
                                        <ResponsiveContainer
                                            width="100%"
                                            height={320}
                                        >

                                        <BarChart
                                            data={
                                                data
                                                    .binaryInvestment
                                            }
                                            layout="vertical"
                                            margin={{
                                                top: 15,
                                                right: 30,
                                                left: 25,
                                                bottom: 5
                                            }}
                                        >

                                            <CartesianGrid
                                                stroke="rgba(148,163,184,0.10)"
                                                horizontal={false}
                                            />


                                            <XAxis
                                                type="number"
                                                domain={[
                                                    0,
                                                    data
                                                        .summary
                                                        .binaryInvestmentCompanyCount
                                                    ||
                                                    1
                                                ]}
                                                stroke="#70819f"
                                                tickLine={false}
                                                axisLine={false}
                                            />


                                            <YAxis
                                                dataKey="name"
                                                type="category"
                                                width={60}
                                                stroke="#9fb3d5"
                                                tickLine={false}
                                                axisLine={false}
                                            />


                                            <Tooltip
                                                content={
                                                    <CustomTooltip />
                                                }
                                            />


                                            <Bar
                                                dataKey="count"
                                                fill="#22d3ee"
                                                radius={[
                                                    0,
                                                    8,
                                                    8,
                                                    0
                                                ]}
                                                maxBarSize={44}
                                            />

                                        </BarChart>

                                        </ResponsiveContainer>
                                        :
                                        <EmptyChart message="No existen respuestas binarias de Excel para este periodo." />
                                    }

                                    {
                                        data.summary.manualInvestmentCompanyCount > 0
                                        &&
                                        <>
                                            <div className="private-sector-chart-heading">
                                                <div>
                                                    <span>CARGA MANUAL</span>
                                                    <h2>Respuestas de propensión a invertir</h2>
                                                </div>
                                                <p>
                                                    {data.summary.manualInvestmentCompanyCount} empresas respondieron en las categorías manuales.
                                                </p>
                                            </div>

                                            <ResponsiveContainer width="100%" height={260}>
                                                <BarChart
                                                    data={data.manualInvestment}
                                                    layout="vertical"
                                                    margin={{ top: 15, right: 30, left: 25, bottom: 5 }}
                                                >
                                                    <CartesianGrid stroke="rgba(148,163,184,0.10)" horizontal={false} />
                                                    <XAxis
                                                        type="number"
                                                        domain={[0, data.summary.manualInvestmentCompanyCount || 1]}
                                                        stroke="#70819f"
                                                        tickLine={false}
                                                        axisLine={false}
                                                    />
                                                    <YAxis
                                                        dataKey="name"
                                                        type="category"
                                                        width={100}
                                                        stroke="#9fb3d5"
                                                        tickLine={false}
                                                        axisLine={false}
                                                    />
                                                    <Tooltip content={<CustomTooltip />} />
                                                    <Bar
                                                        dataKey="count"
                                                        fill="#22d3ee"
                                                        radius={[0, 8, 8, 0]}
                                                        maxBarSize={44}
                                                    />
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </>
                                    }



                                    <div
                                        className="private-sector-invest-summary"
                                    >

                                        <div>

                                            <span>
                                                Propensión
                                            </span>

                                            <strong>

                                                {data.summary.binaryInvestmentCompanyCount > 0
                                                    ? `${formatNumber(data.summary.binaryInvestmentPercentage, 1)}%`
                                                    : "Sin datos"}

                                            </strong>

                                        </div>


                                        <p>

                                            La propensión binaria se calcula
                                            con respuestas de Excel. Las
                                            categorías manuales se presentan
                                            por separado.

                                        </p>

                                    </div>

                                </>
                            )
                        }



                        {/* MACRO */}

                        {
                            tab === "macro"
                            &&
                            (
                                <>

                                    <div
                                        className="private-sector-chart-heading"
                                    >

                                        <div>

                                            <span>
                                                EXPECTATIVAS MACROECONÓMICAS
                                            </span>

                                            <h2>
                                                Percepción de las empresas exportadoras
                                            </h2>

                                        </div>


                                        <p>
                                            Resultados del periodo{" "}
                                            {
                                                data
                                                    .summary
                                                    .semester
                                            }.
                                        </p>

                                    </div>



                                    <div
                                        className="private-sector-macro-tabs"
                                    >

                                        {
                                            macroOptions.map(
                                                (option) => (

                                                    <button
                                                        key={
                                                            option.key
                                                        }
                                                        type="button"
                                                        className={
                                                            macroTab
                                                            ===
                                                            option.key

                                                                ?
                                                                "active"

                                                                :
                                                                ""
                                                        }
                                                        onClick={
                                                            () =>
                                                                setMacroTab(
                                                                    option.key
                                                                )
                                                        }
                                                    >

                                                        {
                                                            option.label
                                                        }

                                                    </button>

                                                )
                                            )
                                        }

                                    </div>



                                    {
                                        currentMacroData
                                            .length
                                        >
                                        0

                                        ?

                                        (

                                            <ResponsiveContainer
                                                width="100%"
                                                height={360}
                                            >

                                                <BarChart
                                                    data={
                                                        currentMacroData
                                                    }
                                                    layout="vertical"
                                                    margin={{
                                                        top: 10,
                                                        right: 30,
                                                        left: 90,
                                                        bottom: 5
                                                    }}
                                                >

                                                    <CartesianGrid
                                                        stroke="rgba(148,163,184,0.10)"
                                                        horizontal={false}
                                                    />


                                                    <XAxis
                                                        type="number"
                                                        domain={[
                                                            0,
                                                            data
                                                                .summary
                                                                .companyCount
                                                            ||
                                                            1
                                                        ]}
                                                        stroke="#70819f"
                                                        tickLine={false}
                                                        axisLine={false}
                                                    />


                                                    <YAxis
                                                        dataKey="name"
                                                        type="category"
                                                        width={210}
                                                        stroke="#9fb3d5"
                                                        tickLine={false}
                                                        axisLine={false}
                                                        tick={{
                                                            fontSize: 12
                                                        }}
                                                    />


                                                    <Tooltip
                                                        content={
                                                            <CustomTooltip />
                                                        }
                                                    />


                                                    <Bar
                                                        dataKey="count"
                                                        fill="#9b8afb"
                                                        radius={[
                                                            0,
                                                            8,
                                                            8,
                                                            0
                                                        ]}
                                                        maxBarSize={36}
                                                    />

                                                </BarChart>

                                            </ResponsiveContainer>

                                        )

                                        :

                                        (
                                            <EmptyChart
                                                message="No existen respuestas para este indicador."
                                            />
                                        )
                                    }

                                </>
                            )
                        }



                        {/* BARRERAS */}

                        {
                            tab === "barrier"
                            &&
                            (
                                <>

                                    <div
                                        className="private-sector-chart-heading"
                                    >

                                        <div>

                                            <span>
                                                BARRERAS AL COMERCIO EXTERIOR
                                            </span>

                                            <h2>
                                                Principales barreras percibidas
                                            </h2>

                                        </div>


                                        <p>
                                            Cantidad de menciones
                                            registradas por barrera.
                                        </p>

                                    </div>



                                    {
                                        data
                                            .barriers
                                            .length
                                        >
                                        0

                                        ?

                                        (

                                            <ResponsiveContainer
                                                width="100%"
                                                height={400}
                                            >

                                                <BarChart
                                                    data={
                                                        data
                                                            .barriers
                                                    }
                                                    layout="vertical"
                                                    margin={{
                                                        top: 10,
                                                        right: 30,
                                                        left: 120,
                                                        bottom: 5
                                                    }}
                                                >

                                                    <CartesianGrid
                                                        stroke="rgba(148,163,184,0.10)"
                                                        horizontal={false}
                                                    />


                                                    <XAxis
                                                        type="number"
                                                        stroke="#70819f"
                                                        tickLine={false}
                                                        axisLine={false}
                                                    />


                                                    <YAxis
                                                        dataKey="name"
                                                        type="category"
                                                        width={250}
                                                        stroke="#9fb3d5"
                                                        tickLine={false}
                                                        axisLine={false}
                                                        tick={{
                                                            fontSize: 12
                                                        }}
                                                    />


                                                    <Tooltip
                                                        content={
                                                            <CustomTooltip />
                                                        }
                                                    />


                                                    <Bar
                                                        dataKey="count"
                                                        fill="#ff4d55"
                                                        radius={[
                                                            0,
                                                            8,
                                                            8,
                                                            0
                                                        ]}
                                                        maxBarSize={34}
                                                    />

                                                </BarChart>

                                            </ResponsiveContainer>

                                        )

                                        :

                                        (
                                            <EmptyChart
                                                message="No existen barreras registradas."
                                            />
                                        )
                                    }

                                </>
                            )
                        }

                    </div>

                </section>

                <PrivateSectorSurveyResults
                    periods={data.periods || []}
                />



                {/* INSIGHTS */}

                <section
                    className="private-sector-insights"
                >

                    <span
                        className="private-sector-overline"
                    >
                        LECTURA DEL PERIODO
                    </span>


                    <h2>
                        Insights del sector
                    </h2>


                    <p
                        className="private-sector-insights-description"
                    >

                        Hallazgos calculados con los
                        datos registrados para el periodo{" "}

                        {
                            data
                                .summary
                                .semester
                        }.

                    </p>



                    <div
                        className="private-sector-insight-grid"
                    >


                        <article>

                            <h3
                                className="cyan-title"
                            >
                                ICE REGISTRADO
                            </h3>

                            <p>

                                El ICE del periodo{" "}

                                {
                                    data
                                        .summary
                                        .semester
                                }

                                {" "}es de{" "}

                                {
                                    formatNumber(
                                        data
                                            .summary
                                            .ice,
                                        2
                                    )
                                }

                                {" "}pts.

                            </p>

                        </article>



                        <article>

                            <h3
                                className="green-title"
                            >
                                PROPENSIÓN A INVERTIR
                            </h3>

                            <p>

                                {data.summary.binaryInvestmentCompanyCount > 0
                                    ? <>
                                        {data.summary.binaryPositiveCount} de {data.summary.binaryInvestmentCompanyCount} empresas presentan intención de invertir, equivalente al {formatNumber(data.summary.binaryInvestmentPercentage, 1)}%.
                                    </>
                                    : "No hay respuestas binarias de Excel para este periodo."}

                            </p>

                        </article>



                        <article>

                            <h3
                                className="purple-title"
                            >
                                EXPECTATIVA DEL PIB
                            </h3>

                            <p>
                                {data.macroSummary.pib
                                    ? <>La respuesta más frecuente es “{data.macroSummary.pib.name}”, con {data.macroSummary.pib.count} empresas ({formatNumber(data.macroSummary.pib.percentage, 1)}%).</>
                                    : "No hay datos disponibles para este indicador."}
                            </p>

                        </article>



                        <article>

                            <h3
                                className="yellow-title"
                            >
                                INFLACIÓN
                            </h3>

                            <p>
                                {data.macroSummary.inflation
                                    ? <>“{data.macroSummary.inflation.name}” concentra {data.macroSummary.inflation.count} respuestas ({formatNumber(data.macroSummary.inflation.percentage, 1)}%).</>
                                    : "No hay datos disponibles para este indicador."}
                            </p>

                        </article>



                        <article>

                            <h3
                                className="cyan-title"
                            >
                                TIPO DE CAMBIO
                            </h3>

                            <p>
                                {data.macroSummary.exchangeRate
                                    ? <>“{data.macroSummary.exchangeRate.name}” registra {data.macroSummary.exchangeRate.count} respuestas ({formatNumber(data.macroSummary.exchangeRate.percentage, 1)}%).</>
                                    : "No hay datos disponibles para este indicador."}
                            </p>

                        </article>



                        <article>

                            <h3
                                className="red-title"
                            >
                                BARRERA PRINCIPAL
                            </h3>

                            <p>

                                {
                                    mainBarrier

                                    ?

                                    `${mainBarrier.name} es la barrera con más menciones: ${mainBarrier.count} (${formatNumber(mainBarrier.percentage, 1)}%).`

                                    :

                                    "No existen barreras registradas."
                                }

                            </p>

                        </article>


                    </div>

                </section>


            </main>


            <Footer />

        </>

    );

}


export default PrivateSector;