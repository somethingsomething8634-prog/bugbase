import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    LuScanSearch,
    LuMapPin,
    LuBugOff,
    LuChevronDown,
    LuChevronUp,
    LuCodeXml,
    LuShapes,
    LuMessageCircle,
    LuListChecks,
    LuHistory,
} from "react-icons/lu";

function StackTraceAnalyzer({
    stackTrace,
    analysisResult,
    analyzing,
    onStackTraceChange,
    onAnalyze,
}) {
    const navigate = useNavigate();

    const [detailsOpen, setDetailsOpen] = useState(false);
    const [matchesOpen, setMatchesOpen] = useState(false);

    const analysis = analysisResult?.analysis;

    const historicalMatches = Array.isArray(
        analysisResult?.historicalMatches
    )
        ? analysisResult.historicalMatches
        : [];

    useEffect(() => {
        setDetailsOpen(false);
        setMatchesOpen(false);
    }, [analysisResult]);

    const inputClass =
        "w-full rounded-md border border-[#262626] bg-[#101010] px-3 py-2.5 text-sm text-[#E5E5E5] outline-none transition-colors placeholder:text-[#737373] focus:border-[#525252] disabled:cursor-not-allowed disabled:opacity-60";

    const sectionClass =
        "rounded-lg border border-[#262626] bg-[#0B0B0B] p-4 sm:p-5";

    const subCardClass =
        "rounded-md border border-[#262626] bg-[#101010] p-4";

    const labelClass = "text-xs font-medium text-[#858585]";

    const valueClass =
        "mt-1.5 break-words text-sm font-medium leading-relaxed text-[#D4D4D4]";

    const badgeClass =
        "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-medium capitalize";

    const cardClass =
        "group block w-full min-w-0 rounded-lg border border-[#303030] bg-[#0B0B0B] p-2.5 text-left transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-[#454545] hover:bg-[#101010] hover:shadow-lg";

    const formatValue = (value) =>
        value === undefined || value === null || value === ""
            ? "Unavailable"
            : value;

    const getBugIdentifier = (targetBug) =>
        targetBug?.bugId ||
        targetBug?.issueKey ||
        targetBug?.identifier ||
        (targetBug?._id
            ? `BUG-${String(targetBug._id).slice(-6).toUpperCase()}`
            : "BUG");

    const getStatusClass = (status) => {
        const value = status?.toLowerCase();

        if (value === "open") {
            return "bg-[#241313] text-[#FF7B72]";
        }

        if (value === "investigating") {
            return "bg-[#0D1B2B] text-[#79C0FF]";
        }

        if (value === "in-progress") {
            return "bg-[#0A2020] text-[#56D6C9]";
        }

        if (value === "fixed") {
            return "bg-[#102116] text-[#3FB950]";
        }

        if (value === "verifying") {
            return "bg-[#1B1228] text-[#BC8CFF]";
        }

        if (value === "resolved") {
            return "bg-[#102019] text-[#56D364]";
        }

        return "bg-[#191D22] text-[#8B949E]";
    };

    const getPriorityClass = (priority) => {
        const value = priority?.toLowerCase();

        if (value === "low") {
            return "bg-[#191D22] text-[#8B949E]";
        }

        if (value === "medium") {
            return "bg-[#0D1B2B] text-[#79C0FF]";
        }

        if (value === "high") {
            return "bg-[#1B1228] text-[#BC8CFF]";
        }

        if (value === "urgent") {
            return "bg-[#241313] text-[#FF7B72]";
        }

        return "bg-[#191D22] text-[#8B949E]";
    };

    const getSeverityClass = (severity) => {
        const value = severity?.toLowerCase();

        if (value === "low") {
            return "bg-[#191D22] text-[#8B949E]";
        }

        if (value === "medium") {
            return "bg-[#0D1B2B] text-[#79C0FF]";
        }

        if (value === "high") {
            return "bg-[#1B1228] text-[#BC8CFF]";
        }

        if (value === "critical") {
            return "bg-[#241313] text-[#FF7B72]";
        }

        return "bg-[#191D22] text-[#8B949E]";
    };

    const getSimilarityLabel = (score) => {
        if (typeof score !== "number" || !Number.isFinite(score)) {
            return "Similarity unavailable";
        }

        return `${score}% Similar`;
    };

    return (
        <section className="min-w-0 rounded-lg border border-[#262626] bg-[#0B0B0B] p-4 sm:p-5">
            <div className="mb-6">
                <h2 className="text-sm font-semibold tracking-tight text-[#F5F5F5]">
                    Stack Trace Analyzer
                </h2>

                <p className="mt-1 text-xs leading-relaxed text-[#858585]">
                    Paste your error message or complete stack trace
                    to identify possible causes and related bugs.
                </p>
            </div>

            <div>
                <label
                    htmlFor="stack-trace-input"
                    className="mb-2 block text-xs font-medium text-[#B0B0B0]"
                >
                    Stack Trace
                </label>

                <textarea
                    id="stack-trace-input"
                    value={stackTrace || ""}
                    onChange={(e) =>
                        onStackTraceChange(e.target.value)
                    }
                    rows={5}
                    placeholder="Paste your error message or stack trace here"
                    spellCheck={false}
                    className={`${inputClass} custom-scrollbar min-h-[130px] resize-y leading-5`}
                />
            </div>

            <div className="mt-3 flex justify-end">
                <button
                    type="button"
                    onClick={onAnalyze}
                    disabled={analyzing || !stackTrace?.trim()}
                    className="inline-flex items-center justify-center rounded-md border border-[#303030] bg-[#1A1A1A] px-4 py-2.5 text-xs font-medium text-[#D4D4D4] transition-colors hover:bg-[#252525] disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {analyzing
                        ? "Analyzing..."
                        : "Analyze Stack Trace"}
                </button>
            </div>

            {analysis && (
                <div className="mt-5 space-y-4">
                    <div className={sectionClass}>
                        <div className="mb-4">
                            <h3 className="text-sm font-semibold tracking-tight text-[#F5F5F5]">
                                Analysis Summary
                            </h3>

                            <p className="mt-1 text-xs text-[#858585]">
                                Overview of the detected error.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className={subCardClass}>
                                <div className="flex items-center justify-between gap-2">
                                    <p className={labelClass}>
                                        Error Type
                                    </p>

                                    <LuCodeXml className="h-4 w-4 shrink-0 text-[#737373]" />
                                </div>

                                <p className={valueClass}>
                                    {formatValue(analysis.errorType)}
                                </p>
                            </div>

                            <div className={subCardClass}>
                                <div className="flex items-center justify-between gap-2">
                                    <p className={labelClass}>
                                        Category
                                    </p>

                                    <LuShapes className="h-4 w-4 shrink-0 text-[#737373]" />
                                </div>

                                <p className={valueClass}>
                                    {formatValue(analysis.category)}
                                </p>
                            </div>

                            <div className={subCardClass}>
                                <div className="flex items-center justify-between gap-2">
                                    <p className={labelClass}>
                                        Error Location
                                    </p>

                                    <LuMapPin className="h-4 w-4 shrink-0 text-[#737373]" />
                                </div>

                                <p className={valueClass}>
                                    {analysis.file
                                        ? `${analysis.file}${analysis.line ? `:${analysis.line}` : ""}`
                                        : analysis.line
                                            ? `Line ${analysis.line}`
                                            : "Unavailable"}
                                </p>
                            </div>

                            <div className={subCardClass}>
                                <div className="flex items-center justify-between gap-2">
                                    <p className={labelClass}>
                                        Error Message
                                    </p>

                                    <LuMessageCircle className="h-4 w-4 shrink-0 text-[#737373]" />
                                </div>

                                <p className={valueClass}>
                                    {formatValue(analysis.message)}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="overflow-hidden rounded-lg border border-[#262626] bg-[#0B0B0B]">
                        <button
                            type="button"
                            onClick={() =>
                                setDetailsOpen((previous) => !previous)
                            }
                            aria-expanded={detailsOpen}
                            className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left transition-colors hover:bg-[#101010] sm:px-5"
                        >
                            <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#262626] bg-[#101010]">
                                    <LuScanSearch className="h-4 w-4 text-[#A3A3A3]" />
                                </div>

                                <div className="min-w-0">
                                    <h3 className="text-sm font-semibold text-[#F5F5F5]">
                                        Detailed Analysis
                                    </h3>

                                    <p className="mt-1 text-xs text-[#858585]">
                                        Error details, location and debugging suggestions
                                    </p>
                                </div>
                            </div>

                            {detailsOpen ? (
                                <LuChevronUp className="h-4 w-4 shrink-0 text-[#858585]" />
                            ) : (
                                <LuChevronDown className="h-4 w-4 shrink-0 text-[#858585]" />
                            )}
                        </button>

                        {detailsOpen && (
                            <div className="space-y-3 border-t border-[#262626] p-4 sm:p-5">
                                <div className="rounded-md border border-[#262626] bg-[#0B0B0B] p-4">
                                    <h4 className="mb-3 text-sm font-semibold text-[#F5F5F5]">
                                        Error Details
                                    </h4>

                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div className="rounded-md bg-[#101010] p-3">
                                            <p className={labelClass}>
                                                Error Type
                                            </p>

                                            <p className={valueClass}>
                                                {formatValue(analysis.errorType)}
                                            </p>
                                        </div>

                                        <div className="rounded-md bg-[#101010] p-3">
                                            <p className={labelClass}>
                                                Category
                                            </p>

                                            <p className={valueClass}>
                                                {formatValue(analysis.category)}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="mt-3 rounded-md bg-[#101010] p-3">
                                        <p className={labelClass}>
                                            Error Message
                                        </p>

                                        <p className={valueClass}>
                                            {formatValue(analysis.message)}
                                        </p>
                                    </div>
                                </div>

                                <div className="rounded-md border border-[#262626] bg-[#0B0B0B] p-4">
                                    <h4 className="mb-3 text-sm font-semibold text-[#F5F5F5]">
                                        Error Location
                                    </h4>

                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                        <div className="rounded-md bg-[#101010] p-3">
                                            <p className={labelClass}>
                                                File
                                            </p>

                                            <p className={valueClass}>
                                                {formatValue(analysis.file)}
                                            </p>
                                        </div>

                                        <div className="rounded-md bg-[#101010] p-3">
                                            <p className={labelClass}>
                                                Line
                                            </p>

                                            <p className={valueClass}>
                                                {formatValue(analysis.line)}
                                            </p>
                                        </div>

                                        <div className="rounded-md bg-[#101010] p-3">
                                            <p className={labelClass}>
                                                Column
                                            </p>

                                            <p className={valueClass}>
                                                {formatValue(analysis.column)}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className={subCardClass}>
                                    <div className="mb-4 flex items-center gap-2">
                                        <LuListChecks className="h-4 w-4 text-[#A3A3A3]" />

                                        <h4 className="text-sm font-semibold text-[#F5F5F5]">
                                            Possible Debugging Suggestions
                                        </h4>
                                    </div>

                                    {Array.isArray(analysis.suggestions) &&
                                        analysis.suggestions.length > 0 ? (
                                        <div className="space-y-3">
                                            {analysis.suggestions.map(
                                                (suggestion, index) => (
                                                    <div
                                                        key={index}
                                                        className="flex items-center gap-4 rounded-md bg-[#0B0B0B] p-4"
                                                    >
                                                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#202020] text-sm font-semibold text-[#B0B0B0]">
                                                            {index + 1}
                                                        </span>

                                                        <p className="min-w-0 text-sm leading-relaxed text-[#D4D4D4]">
                                                            {suggestion}
                                                        </p>
                                                    </div>
                                                )
                                            )}
                                        </div>
                                    ) : (
                                        <p className="rounded-md border border-[#303030] px-3 py-4 text-center text-xs text-[#858585]">
                                            No suggestions available.
                                        </p>
                                    )}

                                    <p className="mt-4 text-xs leading-relaxed text-[#737373]">
                                        These suggestions are possible debugging
                                        directions, not guaranteed root causes.
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="overflow-hidden rounded-lg border border-[#262626] bg-[#0B0B0B]">
                        <button
                            type="button"
                            onClick={() =>
                                setMatchesOpen((previous) => !previous)
                            }
                            aria-expanded={matchesOpen}
                            className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left transition-colors hover:bg-[#101010] sm:px-5"
                        >
                            <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#262626] bg-[#101010]">
                                    <LuHistory className="h-4 w-4 text-[#A3A3A3]" />
                                </div>

                                <div className="min-w-0">
                                    <h3 className="text-sm font-semibold text-[#F5F5F5]">
                                        Historical Bug Matches
                                    </h3>

                                    <p className="mt-1 text-xs text-[#858585]">
                                        Similar error logs found in this project
                                    </p>
                                </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-3">
                                <span className={badgeClass}>
                                    {historicalMatches.length}{" "}
                                    {historicalMatches.length === 1
                                        ? "match"
                                        : "matches"}
                                </span>

                                {matchesOpen ? (
                                    <LuChevronUp className="h-4 w-4 text-[#858585]" />
                                ) : (
                                    <LuChevronDown className="h-4 w-4 text-[#858585]" />
                                )}
                            </div>
                        </button>

                        {matchesOpen && (
                            <div className="border-t border-[#262626] p-4 sm:p-5">
                                {historicalMatches.length > 0 ? (
                                    <div className="max-h-[320px] space-y-2 overflow-y-auto px-1 pt-1 custom-scrollbar">
                                        {historicalMatches.map((match) => {
                                            const identifier =
                                                getBugIdentifier(match);

                                            const status =
                                                match?.status || "open";

                                            const priority =
                                                match?.priority || "medium";

                                            const severity =
                                                match?.severity || "medium";

                                            return (
                                                <button
                                                    key={match._id}
                                                    type="button"
                                                    onClick={() =>
                                                        navigate(`/bugs/${match._id}`)
                                                    }
                                                    className={cardClass}
                                                >
                                                    <div className="flex items-center justify-between gap-3">
                                                        <div className="flex min-w-0 items-center gap-2">
                                                            <span className="truncate text-xs font-semibold text-[#D4D4D4]">
                                                                {identifier}
                                                            </span>

                                                            <span className="inline-flex shrink-0 items-center rounded-full bg-[#292929] px-2 py-0.5 text-[11px] font-semibold text-[#E5E5E5]">
                                                                {getSimilarityLabel(match.similarityScore)}
                                                            </span>
                                                        </div>

                                                        <span className={`${badgeClass} ${getStatusClass(status)}`}>
                                                            {status.replace(/-/g, " ")}
                                                        </span>
                                                    </div>

                                                    <p className="mt-2 break-words text-sm font-semibold leading-5 text-[#D4D4D4] transition-colors group-hover:text-white">
                                                        {match?.title || "Untitled Bug"}
                                                    </p>

                                                    <div className="mt-1.5 flex items-end justify-between gap-2">
                                                        <p className="min-w-0 flex-1 line-clamp-2 text-xs leading-relaxed text-[#858585]">
                                                            {match?.description ||
                                                                "No description available."}
                                                        </p>

                                                        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
                                                            <span className={`${badgeClass} ${getPriorityClass(priority)}`}>
                                                                {priority} Priority
                                                            </span>

                                                            <span className={`${badgeClass} ${getSeverityClass(severity)}`}>
                                                                {severity} Severity
                                                            </span>
                                                        </div>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center justify-center rounded-md border border-[#303030] bg-[#101010] px-5 py-8 text-center">
                                        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-md border border-[#303030] bg-[#171717]">
                                            <LuBugOff className="h-5 w-5 text-[#858585]" />
                                        </div>

                                        <h4 className="text-sm font-semibold text-[#E5E5E5]">
                                            No Similar Bugs Found
                                        </h4>

                                        <p className="mt-2 max-w-sm text-xs leading-relaxed text-[#858585]">
                                            No matching historical bugs were found
                                            for this stack trace. This could be a
                                            new issue in your project.
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </section>
    );
}

export default StackTraceAnalyzer;