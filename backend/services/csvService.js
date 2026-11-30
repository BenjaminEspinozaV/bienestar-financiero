const fs = require("fs");
const csv = require("csv-parser");
const { normalizeObjectValues } = require("../utils/encoding");

function readCSV(filePath) {
    return new Promise((resolve, reject) => {
        const results = [];

        fs.createReadStream(filePath, { encoding: "utf8" })
            .pipe(csv({
                mapHeaders: ({ header }) => (header ? header.trim() : header),
                mapValues: ({ value }) => {
                    if (typeof value !== "string") {
                        return value;
                    }

                    return normalizeObjectValues({ value }).value;
                }
            }))
            .on("data", (data) => {
                results.push(normalizeObjectValues(data));
            })
            .on("end", () => {
                if (results.length === 0) {
                    reject(new Error("El archivo CSV está vacío"));
                    return;
                }

                resolve(results);
            })
            .on("error", (error) => {
                reject(error);
            });
    });
}

module.exports = {
    readCSV
};