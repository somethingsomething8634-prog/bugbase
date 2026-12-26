const stopWords = new Set([
    "i", "me", "my", "we", "our", "you", "your",
    "he", "she", "it", "they", "them", "their",
    "what", "which", "who", "this", "that", "these",
    "those", "is", "are", "was", "were", "be", "been",
    "have", "has", "had", "do", "does", "did",
    "a", "an", "the", "and", "but", "if", "or",
    "because", "as", "of", "at", "by", "for", "with",
    "about", "between", "into", "through", "during",
    "before", "after", "to", "from", "in", "out",
    "on", "off", "over", "under", "again", "then",
    "here", "there", "when", "where", "why", "how",
    "all", "any", "both", "each", "more", "most",
    "other", "some", "such", "only", "same", "than",
    "too", "very", "can", "will", "just", "should",
    "now"
]);

function preprocessText(text) {
    if (!text || typeof text !== "string") {
        return [];
    }

    return text
        .toLowerCase()
        .replace(/[^\w\s]/g, " ")
        .split(/\s+/)
        .filter(word =>
            word.length > 1 && !stopWords.has(word)
        );
}

function preprocessStackTrace(stackTrace) {
    if (!stackTrace || typeof stackTrace !== "string") {
        return [];
    }

    const normalizedTrace = stackTrace
        .toLowerCase()
        .replace(/:\d+:\d+/g, " ")
        .replace(/:\d+/g, " ")
        .replace(/node_modules[\\/][^\s)]+/g, " ")
        .replace(/https?:\/\/[^\s)]+/g, " ")
        .replace(/\b\d+\b/g, " ");

    return preprocessText(normalizedTrace);
}

function calculateTermFrequency(tokens) {
    const frequencies = {};

    if (!Array.isArray(tokens) || tokens.length === 0) {
        return frequencies;
    }

    tokens.forEach(word => {
        frequencies[word] = (frequencies[word] || 0) + 1;
    });

    const totalWords = tokens.length;

    Object.keys(frequencies).forEach(word => {
        frequencies[word] /= totalWords;
    });

    return frequencies;
}

function calculateInverseDocumentFrequency(documents) {
    const documentCount = documents.length;
    const documentFrequency = {};

    if (documentCount === 0) {
        return {};
    }

    documents.forEach(tokens => {
        const uniqueWords = new Set(tokens);

        uniqueWords.forEach(word => {
            documentFrequency[word] =
                (documentFrequency[word] || 0) + 1;
        });
    });

    const inverseFrequency = {};

    Object.keys(documentFrequency).forEach(word => {
        inverseFrequency[word] =
            Math.log(
                (1 + documentCount) /
                (1 + documentFrequency[word])
            ) + 1;
    });

    return inverseFrequency;
}

function createTfidfVector(tokens, inverseFrequency) {
    const termFrequency = calculateTermFrequency(tokens);
    const vector = {};

    Object.keys(termFrequency).forEach(word => {
        vector[word] =
            termFrequency[word] * (inverseFrequency[word] || 0);
    });

    return vector;
}

function calculateCosineSimilarity(vector1, vector2) {
    const words = new Set([
        ...Object.keys(vector1),
        ...Object.keys(vector2)
    ]);

    let dotProduct = 0;
    let magnitude1 = 0;
    let magnitude2 = 0;

    words.forEach(word => {
        const value1 = vector1[word] || 0;
        const value2 = vector2[word] || 0;

        dotProduct += value1 * value2;
        magnitude1 += value1 * value1;
        magnitude2 += value2 * value2;
    });

    if (magnitude1 === 0 || magnitude2 === 0) {
        return 0;
    }

    const similarity =
        dotProduct /
        (Math.sqrt(magnitude1) * Math.sqrt(magnitude2));

    return Math.max(0, Math.min(1, similarity));
}

function calculateFieldSimilarities(newTokens, existingTokenLists) {
    const documents = [newTokens, ...existingTokenLists];

    const inverseFrequency =
        calculateInverseDocumentFrequency(documents);

    const newVector =
        createTfidfVector(newTokens, inverseFrequency);

    return existingTokenLists.map(tokens => {
        const existingVector =
            createTfidfVector(tokens, inverseFrequency);

        return calculateCosineSimilarity(
            newVector,
            existingVector
        );
    });
}

function findSimilarBugs(newTitle, newDescription, existingBugs) {
    if (!Array.isArray(existingBugs)) {
        return [];
    }

    const titleTokens = preprocessText(newTitle);
    const descriptionTokens = preprocessText(newDescription);

    if (titleTokens.length === 0) {
        return [];
    }

    const originalBugs = existingBugs.filter(
        bug => bug && bug.isDuplicate !== true
    );

    if (originalBugs.length === 0) {
        return [];
    }

    const existingTitleTokens = originalBugs.map(
        bug => preprocessText(bug.title)
    );

    const existingDescriptionTokens = originalBugs.map(
        bug => preprocessText(bug.description)
    );

    const titleScores = calculateFieldSimilarities(
        titleTokens,
        existingTitleTokens
    );

    const descriptionScores = calculateFieldSimilarities(
        descriptionTokens,
        existingDescriptionTokens
    );

    return originalBugs
        .map((bug, index) => {
            const existingHasDescription =
                existingDescriptionTokens[index].length > 0;

            const newHasDescription =
                descriptionTokens.length > 0;

            let similarity;

            if (newHasDescription && existingHasDescription) {
                similarity =
                    (titleScores[index] * 0.45) +
                    (descriptionScores[index] * 0.55);
            } else {
                similarity = titleScores[index];
            }

            const similarityScore = Math.round(similarity * 100);

            return {
                bug,
                similarityScore,
                matchType:
                    similarityScore >= 80
                        ? "strong"
                        : similarityScore >= 60
                            ? "possible"
                            : "none"
            };
        })
        .filter(item => item.similarityScore >= 60)
        .sort((a, b) =>
            b.similarityScore - a.similarityScore
        )
        .slice(0, 3);
}

function findSimilarErrorLogs(newStackTrace, existingBugs) {
    if (
        !newStackTrace ||
        typeof newStackTrace !== "string" ||
        !Array.isArray(existingBugs) ||
        existingBugs.length === 0
    ) {
        return [];
    }

    const newTokens = preprocessStackTrace(newStackTrace);

    if (newTokens.length === 0) {
        return [];
    }

    const candidates = existingBugs.filter(
        bug =>
            bug &&
            bug.isDuplicate !== true &&
            typeof bug.errorLogs === "string" &&
            bug.errorLogs.trim()
    );

    if (candidates.length === 0) {
        return [];
    }

    const existingTokenLists = candidates.map(
        bug => preprocessStackTrace(bug.errorLogs)
    );

    const similarityScores = calculateFieldSimilarities(
        newTokens,
        existingTokenLists
    );

    const STACK_TRACE_SIMILARITY_THRESHOLD = 35;

    return candidates
        .map((bug, index) => ({
            bug,
            similarityScore: Math.round(
                similarityScores[index] * 100
            )
        }))
        .filter(
            item =>
                item.similarityScore >=
                STACK_TRACE_SIMILARITY_THRESHOLD
        )
        .sort(
            (a, b) => b.similarityScore - a.similarityScore
        )
        .slice(0, 3);
}

module.exports = {
    preprocessText,
    calculateCosineSimilarity,
    findSimilarBugs,
    findSimilarErrorLogs
};