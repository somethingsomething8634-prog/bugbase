function parseStackTrace(rawTrace) {
    if (!rawTrace || typeof rawTrace !== "string" || !rawTrace.trim()) {
        return {
            errorType: "UnknownError",
            message: "No valid stack trace provided.",
            file: "Unavailable",
            line: "Unavailable",
            column: "Unavailable",
            category: "Runtime Error",
            suggestions: [
                "Provide a valid error message or stack trace.",
                "Check the application logs for more details."
            ]
        };
    }

    const trace = rawTrace.trim();
    const lines = trace.split(/\r?\n/).map((line) => line.trim());

    const errorHeaderMatch = trace.match(
        /^([A-Za-z_$][A-Za-z0-9_$]*(?:Error|Exception))(?::\s*(.*))?$/m
    );

    let errorType = errorHeaderMatch
        ? errorHeaderMatch[1]
        : "Error";

    let message = errorHeaderMatch?.[2]?.trim() || "";

    if (!message) {
        message = lines[0] || "No error message available.";
    }

    let file = "Unavailable";
    let line = "Unavailable";
    let column = "Unavailable";

    for (const stackLine of lines) {
        const locationMatch = stackLine.match(
            /(?:\(|\s)([^()\s]+):(\d+):(\d+)\)?/
        );

        if (locationMatch) {
            const fullPath = locationMatch[1];

            file = fullPath
                .split("/")
                .pop()
                .split("\\")
                .pop()
                .replace(/^file:/, "") || "Unavailable";

            line = locationMatch[2];
            column = locationMatch[3];

            break;
        }
    }

    if (file === "Unavailable") {
        for (const stackLine of lines) {
            const locationMatch = stackLine.match(
                /(?:\(|\s)([^()\s]+):(\d+)\)?/
            );

            if (locationMatch) {
                const fullPath = locationMatch[1];

                file = fullPath
                    .split("/")
                    .pop()
                    .split("\\")
                    .pop()
                    .replace(/^file:/, "") || "Unavailable";

                line = locationMatch[2];
                break;
            }
        }
    }

    let category = "Runtime Error";

    if (errorType === "TypeError") {
        category = "Type Error";
    } else if (errorType === "ReferenceError") {
        category = "Reference Error";
    } else if (errorType === "SyntaxError") {
        category = "Syntax Error";
    }

    let suggestions = [];

    switch (errorType) {
        case "TypeError":
            suggestions = [
                "Check whether an object or variable is null or undefined before accessing its properties.",
                "Verify that function arguments have the expected data types.",
                "Check API responses and make sure the returned data has the expected structure."
            ];
            break;

        case "ReferenceError":
            suggestions = [
                "Check whether the referenced variable has been declared.",
                "Verify variable names for spelling mistakes.",
                "Check whether the required module or variable has been imported correctly.",
                "Review variable scope and initialization order."
            ];
            break;

        case "SyntaxError":
            suggestions = [
                "Inspect the reported line for missing brackets, parentheses or braces.",
                "Check commas, quotation marks and other syntax characters.",
                "Verify that the code uses syntax supported by your JavaScript runtime."
            ];
            break;

        case "RangeError":
            suggestions = [
                "Check whether a value exceeds the allowed range.",
                "Inspect array lengths and numeric arguments.",
                "Check recursive functions for excessive or infinite recursion."
            ];
            break;

        default:
            suggestions = [
                "Start debugging from the first application-related stack frame.",
                "Inspect the values and inputs available at the reported location.",
                "Check recent code changes that may have introduced the error.",
                "Review related logs to understand what happened before the error."
            ];
    }

    return {
        errorType,
        message,
        file,
        line,
        column,
        category,
        suggestions
    };
}

module.exports = { parseStackTrace };