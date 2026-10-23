const QUESTION_CODES = [
    "P01",
    "P02",
    "P03",
    "P11",
    "P12",
    "P13",
    "P27",
    "P43"
];

function buildQuestionResults(questions, responseRows) {
    const rowsByQuestion = new Map();
    for (const row of responseRows) {
        if (!rowsByQuestion.has(row.questionCode)) {
            rowsByQuestion.set(row.questionCode, []);
        }
        rowsByQuestion.get(row.questionCode).push(row);
    }

    return questions.map((question) => {
        const availableOptions = [...question.options.entries()];
        const counts = new Map(availableOptions.map(([code]) => [code, 0]));

        for (const row of rowsByQuestion.get(question.code) || []) {
            if (counts.has(row.response)) {
                counts.set(
                    row.response,
                    counts.get(row.response) + Number(row.responseCount)
                );
            }
        }

        const validResponseCount = [...counts.values()]
            .reduce((total, count) => total + count, 0);
        const base = {
            code: question.code,
            title: question.text
        };

        if (validResponseCount === 0) {
            return {
                ...base,
                status: "empty",
                validResponseCount: 0,
                options: []
            };
        }

        return {
            ...base,
            status: "available",
            validResponseCount,
            options: availableOptions.map(([code, label]) => {
                const count = counts.get(code);
                return {
                    label,
                    count,
                    percentage: Number(
                        ((count / validResponseCount) * 100).toFixed(1)
                    )
                };
            })
        };
    });
}

module.exports = {
    QUESTION_CODES,
    buildQuestionResults
};
