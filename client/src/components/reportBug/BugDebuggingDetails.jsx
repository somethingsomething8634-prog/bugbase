const BugDebuggingDetails = ({
    reproductionSteps,
    setReproductionSteps,
    expectedBehavior,
    setExpectedBehavior,
    actualBehavior,
    setActualBehavior,
    environment,
    setEnvironment,
    errorLogs,
    setErrorLogs,
    fieldClass,
    labelClass,
}) => {
    const textareaClass = `${fieldClass} custom-scrollbar min-h-[120px] resize-y leading-5`;

    return (
        <div className="space-y-5">
            <div className="space-y-1">
                <h2 className="text-base font-semibold tracking-tight text-[#F5F5F5]">
                    Debugging Details
                </h2>

                <p className="text-sm leading-relaxed text-[#8A8A8A]">
                    Add technical details to help identify and reproduce the issue.
                </p>
            </div>

            <div>
                <label className={labelClass}>
                    Reproduction Steps
                </label>

                <textarea
                    value={reproductionSteps}
                    onChange={(e) => setReproductionSteps(e.target.value)}
                    rows={4}
                    placeholder="Describe the steps to reproduce this issue"
                    className={textareaClass}
                />
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="min-w-0">
                    <label className={labelClass}>
                        Expected Behavior
                    </label>

                    <textarea
                        value={expectedBehavior}
                        onChange={(e) => setExpectedBehavior(e.target.value)}
                        rows={4}
                        placeholder="What did you expect to happen?"
                        className={textareaClass}
                    />
                </div>

                <div className="min-w-0">
                    <label className={labelClass}>
                        Actual Behavior
                    </label>

                    <textarea
                        value={actualBehavior}
                        onChange={(e) => setActualBehavior(e.target.value)}
                        rows={4}
                        placeholder="What happened instead?"
                        className={textareaClass}
                    />
                </div>
            </div>

            <div>
                <label className={labelClass}>
                    Environment
                </label>

                <input
                    type="text"
                    value={environment}
                    onChange={(e) => setEnvironment(e.target.value)}
                    placeholder="e.g. Node.js 20, Windows 11, Chrome"
                    className={fieldClass}
                />
            </div>

            <div>
                <label className={labelClass}>
                    Console or Error Logs
                </label>

                <textarea
                    value={errorLogs}
                    onChange={(e) => setErrorLogs(e.target.value)}
                    rows={5}
                    placeholder="Paste relevant console errors, stack traces, or logs"
                    className={textareaClass}
                />
            </div>
        </div>
    );
};

export default BugDebuggingDetails;