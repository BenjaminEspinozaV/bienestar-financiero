const test = require("node:test");
const assert = require("node:assert/strict");
const {
    buildQuestionResults
} = require("../services/privateSectorSurveyResults");
const {
    getOfficialQuestionDefinitions
} = require("../services/privateSectorSurveyParser");

const officialQuestions = getOfficialQuestionDefinitions();
const selectedQuestions = ["P01", "P02", "P03", "P11", "P12", "P13", "P27", "P43"]
    .map((code) => officialQuestions.find((question) => question.code === code));

test("uses official option labels and maps response codes", () => {
    const results = buildQuestionResults(selectedQuestions, [
        { questionCode: "P01", response: "A", responseCount: 6 },
        { questionCode: "P01", response: "B", responseCount: 4 }
    ]);

    assert.equal(results[0].status, "available");
    assert.deepEqual(results[0].options, [
        { label: "Santa Cruz", count: 6, percentage: 60 },
        { label: "La Paz", count: 4, percentage: 40 },
        { label: "Cochabamba", count: 0, percentage: 0 }
    ]);
});

for (const sampleSize of [1, 5, 8]) {
    test(`shows the full distribution for ${sampleSize} valid answers`, () => {
        const [result] = buildQuestionResults(
            [selectedQuestions[0]],
            [
                {
                    questionCode: "P01",
                    response: "A",
                    responseCount: sampleSize - 1
                },
                { questionCode: "P01", response: "B", responseCount: 1 }
            ]
        );

        assert.equal(result.status, "available");
        assert.equal(result.validResponseCount, sampleSize);
        assert.deepEqual(result.options.slice(0, 2), [
            {
                label: "Santa Cruz",
                count: sampleSize - 1,
                percentage: Number((((sampleSize - 1) / sampleSize) * 100).toFixed(1))
            },
            {
                label: "La Paz",
                count: 1,
                percentage: Number((100 / sampleSize).toFixed(1))
            }
        ]);
    });
}

test("returns an empty state without dividing by zero", () => {
    const [result] = buildQuestionResults([selectedQuestions[0]], []);

    assert.equal(result.status, "empty");
    assert.equal(result.validResponseCount, 0);
    assert.deepEqual(result.options, []);
});

test("ignores response values outside the official options", () => {
    const [result] = buildQuestionResults(
        [selectedQuestions[0]],
        [
            { questionCode: "P01", response: "A", responseCount: 10 },
            { questionCode: "P01", response: "PRIVATE", responseCount: 1 }
        ]
    );

    assert.equal(result.status, "available");
    assert.equal(result.validResponseCount, 10);
});