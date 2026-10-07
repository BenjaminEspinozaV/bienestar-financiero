function normalizeText(value) {
    if (typeof value !== "string") {
        return value;
    }

    const trimmedValue = value.trim();

    if (!trimmedValue) {
        return trimmedValue;
    }

    const mojibakePattern = /Ã|Â|â€|â€™|â€œ|â€|â€“|â€”|Â¡|Â¿/;

    if (!mojibakePattern.test(trimmedValue)) {
        return trimmedValue;
    }

    try {
        const repairedValue = Buffer.from(trimmedValue, "latin1").toString("utf8");

        if (repairedValue && repairedValue !== trimmedValue) {
            return repairedValue;
        }
    } catch (error) {
        // Ignore and keep original text when it cannot be repaired safely.
    }

    return trimmedValue;
}

function normalizeObjectValues(object) {
    if (!object || typeof object !== "object") {
        return object;
    }

    return Object.fromEntries(
        Object.entries(object).map(([key, value]) => [
            key,
            typeof value === "string" ? normalizeText(value) : value
        ])
    );
}

module.exports = {
    normalizeText,
    normalizeObjectValues
};
