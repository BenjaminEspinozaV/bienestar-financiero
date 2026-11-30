import { useEffect, useMemo, useState } from "react";
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    LabelList,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis
} from "recharts";
import { getPrivateSectorSurveyResults } from "../../services/privateSectorSurveyResultsService";
import "./PrivateSectorSurveyResults.css";

const QUESTION_GROUPS = [
    {
        title: "Características empresariales",
        description: "Perfil territorial, sectorial y tamaño de las empresas encuestadas.",
        codes: ["P01", "P02", "P03"]
    },
    {
        title: "Expectativas económicas",
        description: "Percepciones empresariales sobre la evolución de variables macroeconómicas.",
        codes: ["P11", "P12", "P13"]
    },
    {
        title: "Barreras e inversión",
        description: "Obstáculos para exportar e intención de inversión en los próximos 12 meses.",
        codes: ["P27", "P43"]
    }
];

const QUESTION_LAYOUTS = {
    P01: "horizontal",
    P02: "horizontal",
    P03: "donut",
    P11: "horizontal",
    P12: "horizontal",
    P13: "horizontal",
    P27: "horizontal",
    P43: "horizontal"
};

const CHART_COLORS = [
    "#22d3ee",
    "#9b8afb",
    "#35d49a",
    "#ffc629",
    "#ff8c69",
    "#6f9cff",
    "#e879f9",
    "#a3e635",
    "#fb7185"
];

function formatNumber(value) {
    return new Intl.NumberFormat("es-BO", {
        maximumFractionDigits: 1
    }).format(Number(value) || 0);
}

function SurveyTooltip({ active, payload }) {
    if (!active || !payload?.length) {
        return null;
    }

    const item = payload[0].payload;
    return (
        <div className="spe-chart-tooltip">
            <strong>{item.label}</strong>
            <span>{formatNumber(item.count)} respuestas</span>
            <small>{formatNumber(item.percentage)}%</small>
        </div>
    );
}

function SurveyBarLabel({ x, y, width, height, payload, layout }) {
    if (!payload) {
        return null;
    }

    const isHorizontal = layout === "horizontal";
    return (
        <text
            x={isHorizontal ? x + width + 7 : x + width / 2}
            y={isHorizontal ? y + height / 2 : y - 7}
            fill="#c9d5e8"
            fontSize={10}
            textAnchor={isHorizontal ? "start" : "middle"}
            dominantBaseline={isHorizontal ? "central" : "auto"}
        >
            {formatNumber(payload.count)} · {formatNumber(payload.percentage)}%
        </text>
    );
}

function SurveyChart({ question }) {
    const layout = QUESTION_LAYOUTS[question.code];
    const chartHeight = layout === "horizontal"
        ? Math.max(170, question.options.length * 31 + 40)
        : 190;

    return (
        <article className="spe-chart-card">
            <div className="spe-chart-card-heading">
                <span>{question.code}</span>
                <h3>{question.title}</h3>
                <p>
                    {question.status === "available"
                        ? `${formatNumber(question.validResponseCount)} respuestas válidas`
                        : "Sin respuestas registradas"}
                </p>
            </div>

            {question.status === "empty" ? (
                <div className="spe-chart-state">
                    Sin respuestas registradas.
                </div>
            ) : layout === "donut" ? (
                <div className="spe-donut-layout">
                    <div className="spe-donut">
                        <ResponsiveContainer width="100%" height={190}>
                            <PieChart>
                                <Tooltip content={<SurveyTooltip />} />
                                <Pie
                                    data={question.options}
                                    dataKey="count"
                                    nameKey="label"
                                    innerRadius={48}
                                    outerRadius={70}
                                    paddingAngle={2}
                                >
                                    {question.options.map((option, index) => (
                                        <Cell
                                            key={option.label}
                                            fill={CHART_COLORS[index % CHART_COLORS.length]}
                                        />
                                    ))}
                                </Pie>
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                    <ul className="spe-donut-legend">
                        {question.options.map((option, index) => (
                            <li key={option.label}>
                                <span
                                    className="spe-legend-dot"
                                    style={{
                                        backgroundColor: CHART_COLORS[index % CHART_COLORS.length]
                                    }}
                                />
                                <span>{option.label}</span>
                                <strong>{formatNumber(option.percentage)}%</strong>
                                <small>{formatNumber(option.count)}</small>
                            </li>
                        ))}
                    </ul>
                </div>
            ) : (
                <ResponsiveContainer width="100%" height={chartHeight}>
                    <BarChart
                        data={question.options}
                        layout={layout === "horizontal" ? "vertical" : "horizontal"}
                        margin={layout === "horizontal"
                            ? { top: 8, right: 92, left: 4, bottom: 8 }
                            : { top: 22, right: 12, left: 0, bottom: 8 }}
                    >
                        <CartesianGrid
                            stroke="rgba(148,163,184,0.12)"
                            horizontal={layout !== "horizontal"}
                            vertical={layout === "horizontal"}
                        />
                        {layout === "horizontal" ? (
                            <>
                                <XAxis
                                    type="number"
                                    allowDecimals={false}
                                    domain={[0, (dataMax) => Math.max(dataMax * 1.2, 1)]}
                                    stroke="#70819f"
                                    tickLine={false}
                                    axisLine={false}
                                />
                                <YAxis
                                    dataKey="label"
                                    type="category"
                                    width={190}
                                    stroke="#9fb3d5"
                                    tickLine={false}
                                    axisLine={false}
                                    tick={{ fontSize: 10 }}
                                />
                            </>
                        ) : (
                            <>
                                <XAxis
                                    dataKey="label"
                                    type="category"
                                    stroke="#9fb3d5"
                                    tickLine={false}
                                    axisLine={false}
                                    tick={{ fontSize: 11 }}
                                />
                                <YAxis
                                    type="number"
                                    allowDecimals={false}
                                    domain={[0, (dataMax) => Math.max(dataMax * 1.2, 1)]}
                                    stroke="#70819f"
                                    tickLine={false}
                                    axisLine={false}
                                />
                            </>
                        )}
                        <Tooltip content={<SurveyTooltip />} />
                        <Bar
                            dataKey="count"
                            fill="#22d3ee"
                            radius={layout === "horizontal" ? [0, 7, 7, 0] : [7, 7, 0, 0]}
                            maxBarSize={32}
                        >
                            <LabelList content={<SurveyBarLabel layout={layout} />} />
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            )}
        </article>
    );
}

function PrivateSectorSurveyResults({ periods = [] }) {
    const [selectedSemester, setSelectedSemester] = useState("");
    const [activeGroup, setActiveGroup] = useState(QUESTION_GROUPS[0].title);
    const [results, setResults] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const semesterOptions = useMemo(() => {
        const semesters = new Set([
            ...(results?.semesters || []).map((item) => item.semester),
            ...periods.map((item) => item.semester)
        ]);
        return [...semesters].sort((left, right) => {
            const [, leftHalf, leftYear] = /^S([12]) (\d{4})$/.exec(left) || [];
            const [, rightHalf, rightYear] = /^S([12]) (\d{4})$/.exec(right) || [];
            return Number(rightYear) - Number(leftYear)
                || Number(rightHalf) - Number(leftHalf);
        });
    }, [periods, results?.semesters]);
    const fallbackSemester = periods[0]?.semester || "";

    async function loadResults(semester = "") {
        setLoading(true);
        setError("");
        setResults(null);

        try {
            const response = await getPrivateSectorSurveyResults(semester);
            setResults(response);
            setSelectedSemester(response.semester || semester);
        } catch (loadError) {
            setError(
                loadError.message
                || "No se pudieron cargar los resultados de encuestas SPE."
            );
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        let mounted = true;

        async function loadInitialResults() {
            try {
                const response = await getPrivateSectorSurveyResults();
                if (!mounted) {
                    return;
                }
                if (!response.semester && fallbackSemester) {
                    const fallback = await getPrivateSectorSurveyResults(
                        fallbackSemester
                    );
                    if (!mounted) {
                        return;
                    }
                    setResults(fallback);
                    setSelectedSemester(fallbackSemester);
                } else {
                    setResults(response);
                    setSelectedSemester(response.semester || "");
                }
            } catch (loadError) {
                if (mounted) {
                    setError(
                        loadError.message
                        || "No se pudieron cargar los resultados de encuestas SPE."
                    );
                }
            } finally {
                if (mounted) {
                    setLoading(false);
                }
            }
        }

        loadInitialResults();
        return () => {
            mounted = false;
        };
    }, [fallbackSemester]);

    const questionsByCode = new Map(
        (results?.questions || []).map((question) => [question.code, question])
    );
    const noSurveys = !loading && results && results.summary.surveyCount === 0;

    return (
        <section className="private-sector-spe" aria-labelledby="spe-results-title">
            <div className="spe-section-heading">
                <div>
                    <span className="spe-section-overline">ENCUESTAS INDIVIDUALES · DATOS SPE</span>
                    <h2 id="spe-results-title">Resultados de encuestas SPE</h2>
                    <p>
                        Distribuciones calculadas a partir de respuestas individuales del semestre.
                        Separadas de los indicadores históricos agregados de E16. El tamaño de muestra
                        se indica en cada gráfico; son resultados descriptivos y no necesariamente
                        representativos de todas las empresas exportadoras.
                    </p>
                </div>
                <label className="spe-semester-filter">
                    <span>SEMESTRE DE ENCUESTAS</span>
                    <select
                        value={selectedSemester}
                        onChange={(event) => {
                            setSelectedSemester(event.target.value);
                            loadResults(event.target.value);
                        }}
                        disabled={loading || semesterOptions.length === 0}
                    >
                        {semesterOptions.length === 0 && (
                            <option value="">Sin semestres registrados</option>
                        )}
                        {semesterOptions.map((semester) => (
                            <option key={semester} value={semester}>{semester}</option>
                        ))}
                    </select>
                </label>
            </div>

            {error && (
                <div className="spe-state spe-error" role="alert">
                    <span>{error}</span>
                    <button
                        type="button"
                        onClick={() => loadResults(selectedSemester)}
                    >
                        Reintentar
                    </button>
                </div>
            )}

            {loading && (
                <div className="spe-state" role="status">
                    <span className="spe-loader" />
                    Cargando resultados de encuestas SPE…
                </div>
            )}

            {!loading && !error && results && (
                <>
                    <div className="spe-kpi-grid">
                        <article className="spe-kpi-card">
                            <span>ENCUESTAS DEL SEMESTRE</span>
                            <strong>{formatNumber(results.summary.surveyCount)}</strong>
                            <small>{results.semester || "Sin semestre seleccionado"}</small>
                        </article>
                        <article className="spe-kpi-card">
                            <span>RESPUESTAS REGISTRADAS</span>
                            <strong>{formatNumber(results.summary.answerCount)}</strong>
                            <small>Respuestas no vacías almacenadas</small>
                        </article>
                        <article className="spe-kpi-card">
                            <span>PREGUNTAS CON RESPUESTAS</span>
                            <strong>{formatNumber(results.summary.questionsWithResponses)}</strong>
                            <small>Preguntas distintas del cuestionario</small>
                        </article>
                    </div>

                    {noSurveys ? (
                        <div className="spe-state spe-no-data">
                            No existen encuestas SPE registradas para este semestre
                        </div>
                    ) : (
                        <div className="spe-groups">
                            <div className="spe-tabs" role="tablist" aria-label="Categorías de encuestas SPE">
                                {QUESTION_GROUPS.map((group) => {
                                    const isActive = activeGroup === group.title;
                                    const tabId = `spe-tab-${group.codes[0]}`;
                                    const panelId = `spe-panel-${group.codes[0]}`;

                                    return (
                                        <button
                                            key={group.title}
                                            id={tabId}
                                            type="button"
                                            role="tab"
                                            className={isActive ? "active" : ""}
                                            aria-selected={isActive}
                                            aria-controls={panelId}
                                            onClick={() => setActiveGroup(group.title)}
                                        >
                                            {group.title}
                                        </button>
                                    );
                                })}
                            </div>
                            {QUESTION_GROUPS.filter((group) => group.title === activeGroup).map((group) => (
                                <section
                                    className="spe-category"
                                    id={`spe-panel-${group.codes[0]}`}
                                    key={group.title}
                                    role="tabpanel"
                                    aria-labelledby={`spe-tab-${group.codes[0]}`}
                                >
                                    <div className="spe-category-heading">
                                        <p>{group.description}</p>
                                    </div>
                                    <div className="spe-chart-grid">
                                        {group.codes.map((code) => {
                                            const question = questionsByCode.get(code);
                                            return question
                                                ? <SurveyChart key={code} question={question} />
                                                : null;
                                        })}
                                    </div>
                                </section>
                            ))}
                        </div>
                    )}
                </>
            )}
        </section>
    );
}

export default PrivateSectorSurveyResults;
