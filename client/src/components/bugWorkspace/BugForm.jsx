import { useState } from "react";

function BugForm({
    mode = "all",
    title,
    description,
    reproductionSteps,
    expectedBehavior,
    actualBehavior,
    environment,
    errorLogs,
    investigationNotes,
    resolutionNotes,
    canEdit,
    saveInProgress,
    savingDetails,
    savingDiagnostics,
    detailsConflict,
    diagnosticsConflict,
    detailsConflictMessage,
    diagnosticsConflictMessage,
    onKeepDetailsChanges,
    onDiscardDetailsChanges,
    onKeepDiagnosticsChanges,
    onDiscardDiagnosticsChanges,
    onFieldChange,
    onSaveDetails,
    onSaveDiagnostics,
}) {
    const [titleError, setTitleError] = useState("");

    const fieldClass =
        "w-full rounded-md border border-[#262626] bg-[#101010] px-3 py-2.5 text-sm text-[#E5E5E5] outline-none transition-colors placeholder:text-[#666666] focus:border-[#525252] focus:bg-[#121212] disabled:cursor-not-allowed disabled:bg-[#141414] disabled:opacity-60";

    const textareaClass =
        `${fieldClass} custom-scrollbar resize-y leading-5`;

    const labelClass =
        "mb-2 block text-xs font-medium text-[#B0B0B0]";

    const sectionClass =
        "rounded-lg border border-[#262626] bg-[#0B0B0B] p-4 sm:p-5";

    const handleDetailsSubmit = (e) => {
        e.preventDefault();

        if (!title?.trim()) {
            setTitleError("Bug title is required.");
            return;
        }

        setTitleError("");
        onSaveDetails(e);
    };

    const handleDiagnosticsSubmit = (e) => {
        e.preventDefault();
        onSaveDiagnostics(e);
    };

    const handleTitleChange = (value) => {
        onFieldChange("title", value);

        if (value.trim()) {
            setTitleError("");
        }
    };

    const renderConflictPanel = (
        message,
        onKeep,
        onDiscard,
        saving
    ) => (
        <div className="mt-5 rounded-lg border border-[#383838] bg-[#101010] p-4">
            <h3 className="text-sm font-semibold text-[#F5F5F5]">
                Changes Conflict
            </h3>

            <p className="mt-1.5 text-xs leading-relaxed text-[#858585]">
                {message ||
                    "A teammate changed one or more fields in this section. Review the latest values before continuing."}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
                <button
                    type="button"
                    onClick={onKeep}
                    disabled={saveInProgress || saving}
                    className="rounded-md border border-[#E5E5E5] bg-[#E5E5E5] px-3.5 py-2 text-xs font-semibold text-[#111111] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                    Keep My Changes
                </button>

                <button
                    type="button"
                    onClick={onDiscard}
                    disabled={saveInProgress || saving}
                    className="rounded-md border border-[#303030] bg-[#141414] px-3.5 py-2 text-xs font-medium text-[#D4D4D4] transition hover:border-[#454545] hover:bg-[#1D1D1D] disabled:cursor-not-allowed disabled:opacity-50"
                >
                    Discard My Changes
                </button>
            </div>
        </div>
    );

    return (
        <div className="space-y-5">
            {(mode === "all" || mode === "details") && (
                <form
                    onSubmit={handleDetailsSubmit}
                    noValidate
                    className={sectionClass}
                >
                    <div className="mb-5">
                        <h2 className="text-sm font-semibold tracking-tight text-[#F5F5F5]">
                            Bug Details
                        </h2>

                        <p className="mt-1 text-xs leading-relaxed text-[#858585]">
                            Basic information about the reported bug.
                        </p>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <label htmlFor="bug-title" className={labelClass}>
                                Bug Title
                            </label>

                            <input
                                id="bug-title"
                                type="text"
                                value={title}
                                onChange={(e) =>
                                    handleTitleChange(e.target.value)
                                }
                                disabled={!canEdit || saveInProgress}
                                maxLength={200}
                                placeholder="Enter a clear, concise bug title"
                                spellCheck={false}
                                aria-invalid={!!titleError}
                                aria-describedby={
                                    titleError
                                        ? "bug-title-error"
                                        : undefined
                                }
                                className={`${fieldClass} ${
                                    titleError
                                        ? "border-red-500/60 focus:border-red-500"
                                        : ""
                                }`}
                            />

                            {titleError && (
                                <p
                                    id="bug-title-error"
                                    className="mt-2 text-xs text-red-400"
                                >
                                    {titleError}
                                </p>
                            )}
                        </div>

                        <div>
                            <label
                                htmlFor="bug-description"
                                className={labelClass}
                            >
                                Description
                            </label>

                            <textarea
                                id="bug-description"
                                value={description}
                                onChange={(e) =>
                                    onFieldChange(
                                        "description",
                                        e.target.value
                                    )
                                }
                                disabled={!canEdit || saveInProgress}
                                rows={5}
                                spellCheck={false}
                                className={`${textareaClass} min-h-0`}
                            />
                        </div>
                    </div>

                    {detailsConflict &&
                        renderConflictPanel(
                            detailsConflictMessage,
                            onKeepDetailsChanges,
                            onDiscardDetailsChanges,
                            savingDetails
                        )}

                    {canEdit && (
                        <div className="mt-5 flex justify-end pt-1">
                            <button
                                type="submit"
                                disabled={saveInProgress}
                                className="inline-flex w-full items-center justify-center rounded-md border border-[#E5E5E5] bg-[#E5E5E5] px-4 py-2.5 text-xs font-semibold text-[#111111] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                            >
                                {savingDetails
                                    ? "Saving..."
                                    : "Save Bug Details"}
                            </button>
                        </div>
                    )}
                </form>
            )}

            {(mode === "all" || mode === "diagnostics") && (
                <form
                    onSubmit={handleDiagnosticsSubmit}
                    noValidate
                    className={sectionClass}
                >
                    <div className="mb-5 space-y-1">
                        <h2 className="text-sm font-semibold tracking-tight text-[#F5F5F5]">
                            Technical Diagnostics
                        </h2>

                        <p className="text-xs leading-relaxed text-[#858585]">
                            Add technical details to help identify and reproduce the issue.
                        </p>
                    </div>

                    <div className="space-y-5">
                        <div>
                            <label
                                htmlFor="bug-reproduction-steps"
                                className={labelClass}
                            >
                                Reproduction Steps
                            </label>

                            <textarea
                                id="bug-reproduction-steps"
                                value={reproductionSteps || ""}
                                onChange={(e) =>
                                    onFieldChange(
                                        "reproductionSteps",
                                        e.target.value
                                    )
                                }
                                disabled={!canEdit || saveInProgress}
                                rows={4}
                                placeholder="Describe the steps to reproduce this issue"
                                spellCheck={false}
                                className={`${textareaClass} min-h-[120px]`}
                            />
                        </div>

                        <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2">
                            <div className="min-w-0">
                                <label
                                    htmlFor="bug-expected-behavior"
                                    className={labelClass}
                                >
                                    Expected Behavior
                                </label>

                                <textarea
                                    id="bug-expected-behavior"
                                    value={expectedBehavior || ""}
                                    onChange={(e) =>
                                        onFieldChange(
                                            "expectedBehavior",
                                            e.target.value
                                        )
                                    }
                                    disabled={!canEdit || saveInProgress}
                                    rows={4}
                                    placeholder="What did you expect to happen?"
                                    spellCheck={false}
                                    className={`${textareaClass} min-h-[120px]`}
                                />
                            </div>

                            <div className="min-w-0">
                                <label
                                    htmlFor="bug-actual-behavior"
                                    className={labelClass}
                                >
                                    Actual Behavior
                                </label>

                                <textarea
                                    id="bug-actual-behavior"
                                    value={actualBehavior || ""}
                                    onChange={(e) =>
                                        onFieldChange(
                                            "actualBehavior",
                                            e.target.value
                                        )
                                    }
                                    disabled={!canEdit || saveInProgress}
                                    rows={4}
                                    placeholder="What happened instead?"
                                    spellCheck={false}
                                    className={`${textareaClass} min-h-[120px]`}
                                />
                            </div>
                        </div>

                        <div>
                            <label
                                htmlFor="bug-environment"
                                className={labelClass}
                            >
                                Environment
                            </label>

                            <input
                                id="bug-environment"
                                type="text"
                                value={environment || ""}
                                onChange={(e) =>
                                    onFieldChange(
                                        "environment",
                                        e.target.value
                                    )
                                }
                                disabled={!canEdit || saveInProgress}
                                placeholder="e.g. Node.js 20, Windows 11, Chrome"
                                spellCheck={false}
                                className={fieldClass}
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="bug-error-logs"
                                className={labelClass}
                            >
                                Console or Error Logs
                            </label>

                            <textarea
                                id="bug-error-logs"
                                value={errorLogs || ""}
                                onChange={(e) =>
                                    onFieldChange("errorLogs", e.target.value)
                                }
                                disabled={!canEdit || saveInProgress}
                                rows={5}
                                placeholder="Paste relevant console errors, stack traces, or logs"
                                spellCheck={false}
                                className={`${textareaClass} min-h-[120px]`}
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="bug-investigation-notes"
                                className={labelClass}
                            >
                                Investigation Notes
                            </label>

                            <textarea
                                id="bug-investigation-notes"
                                value={investigationNotes || ""}
                                onChange={(e) =>
                                    onFieldChange(
                                        "investigationNotes",
                                        e.target.value
                                    )
                                }
                                disabled={!canEdit || saveInProgress}
                                rows={3}
                                placeholder="Add investigation findings"
                                spellCheck={false}
                                className={`${textareaClass} min-h-0`}
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="bug-resolution-notes"
                                className={labelClass}
                            >
                                Resolution Notes
                            </label>

                            <textarea
                                id="bug-resolution-notes"
                                value={resolutionNotes || ""}
                                onChange={(e) =>
                                    onFieldChange(
                                        "resolutionNotes",
                                        e.target.value
                                    )
                                }
                                disabled={!canEdit || saveInProgress}
                                rows={3}
                                placeholder="Describe how the bug was resolved"
                                spellCheck={false}
                                className={`${textareaClass} min-h-0`}
                            />
                        </div>
                    </div>

                    {diagnosticsConflict &&
                        renderConflictPanel(
                            diagnosticsConflictMessage,
                            onKeepDiagnosticsChanges,
                            onDiscardDiagnosticsChanges,
                            savingDiagnostics
                        )}

                    {canEdit && (
                        <div className="mt-5 flex justify-end pt-1">
                            <button
                                type="submit"
                                disabled={saveInProgress}
                                className="inline-flex w-full items-center justify-center rounded-md border border-[#E5E5E5] bg-[#E5E5E5] px-4 py-2.5 text-xs font-semibold text-[#111111] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                            >
                                {savingDiagnostics
                                    ? "Saving..."
                                    : "Save Technical Diagnostics"}
                            </button>
                        </div>
                    )}
                </form>
            )}
        </div>
    );
}

export default BugForm;