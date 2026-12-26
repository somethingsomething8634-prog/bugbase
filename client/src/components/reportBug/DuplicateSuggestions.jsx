import { LuGitBranch } from "react-icons/lu";

const DuplicateSuggestions = ({
    showDuplicateWarning,
    similarBugs,
    selectedCardKey,
    getBugMaster,
    handleSelectDuplicateBug,
}) => {
    if (!showDuplicateWarning) return null;

    return (
        <div className="space-y-3 rounded-lg border border-[#262626] bg-[#0B0B0B] p-3 sm:p-4">
            <div className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold tracking-tight text-[#F5F5F5]">
                        Similar Bugs Detected
                    </h3>

                    <span className="rounded-md border border-[#303030] bg-[#151515] px-2 py-1 text-xs font-medium tabular-nums text-[#A3A3A3]">
                        {similarBugs.length}{" "}
                        {similarBugs.length === 1
                            ? "Suggestion"
                            : "Suggestions"}
                    </span>
                </div>

                <p className="text-xs leading-relaxed text-[#8A8A8A]">
                    Explore similar reports before creating a new one.
                </p>
            </div>

            <div className="space-y-2">
                {similarBugs.map((item, idx) => {
                    const bug = item.bug || item;
                    const uniqueKey = bug._id || idx;

                    const isChildDup = Boolean(
                        bug.isDuplicate || bug.duplicateOf
                    );

                    const isSelected = selectedCardKey === uniqueKey;

                    const rawScore =
                        item.similarityScore !== undefined
                            ? Number(item.similarityScore)
                            : Number(item.similarity || 0) * 100;

                    const score = Math.max(
                        0,
                        Math.min(100, Math.round(rawScore))
                    );

                    const isStrongMatch = score >= 80;

                    const masterBug = isChildDup
                        ? getBugMaster(bug)
                        : bug;

                    const displayBugId = masterBug?._id
                        ? String(masterBug._id)
                        : bug._id
                            ? String(bug._id)
                            : null;

                    return (
                        <div
                            key={uniqueKey}
                            className={`min-w-0 rounded-lg border p-3 transition-colors duration-200 ${isSelected
                                    ? "border-[#505050] bg-[#151515]"
                                    : "border-[#262626] bg-[#101010] hover:border-[#404040]"
                                }`}
                        >
                            <div className="flex min-w-0 items-center justify-between gap-3">
                                <span className="shrink-0 text-xs font-semibold tracking-wide text-[#D4D4D4]">
                                    {displayBugId
                                        ? `BUG-${displayBugId.slice(-6).toUpperCase()}`
                                        : "BUG-ID UNAVAILABLE"}
                                </span>

                                <span
                                    className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${isStrongMatch
                                            ? "bg-[#241313] text-[#FF7B72]"
                                            : "bg-[#191D22] text-[#8B949E]"
                                        }`}
                                >
                                    {score}% match
                                </span>
                            </div>

                            <p className="mt-1 break-words text-sm font-semibold leading-5 tracking-tight text-white [overflow-wrap:anywhere]">
                                {bug.title || "Untitled Bug"}
                            </p>

                            <div className="mt-0.5 flex min-w-0 items-end justify-between gap-2">
                                <p className="min-w-0 flex-1 line-clamp-2 break-words text-xs leading-4 text-[#8B949E] [overflow-wrap:anywhere]">
                                    {bug.description ||
                                        "No description provided."}
                                </p>

                                <button
                                    type="button"
                                    disabled={
                                        isChildDup && !masterBug?._id
                                    }
                                    onClick={() =>
                                        handleSelectDuplicateBug(
                                            item,
                                            uniqueKey
                                        )
                                    }
                                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${isSelected
                                            ? "border border-[#404040] bg-[#191919] text-[#E5E5E5] hover:bg-[#222222]"
                                            : "bg-white text-black hover:bg-[#E5E5E5]"
                                        }`}
                                >
                                    <LuGitBranch className="h-3.5 w-3.5 shrink-0" />

                                    {isSelected
                                        ? "Unlink"
                                        : "Link as Duplicate"}
                                </button>
                            </div>

                            {isChildDup && masterBug && (
                                <p className="mt-1 break-words text-xs text-[#737373]">
                                    Original master:{" "}
                                    <span className="text-[#A3A3A3]">
                                        {masterBug.title ||
                                            "Original Master Bug"}
                                    </span>
                                </p>
                            )}

                            {isChildDup && !masterBug && (
                                <p className="mt-1 text-xs leading-relaxed text-red-400">
                                    Original master details are unavailable.
                                    This suggestion cannot be selected.
                                </p>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default DuplicateSuggestions;