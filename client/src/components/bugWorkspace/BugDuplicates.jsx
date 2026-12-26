import { useState } from "react";
import { Link } from "react-router-dom";
import {
    FiGitBranch,
    FiChevronDown,
    FiCheck,
} from "react-icons/fi";
import { LuSearchX } from "react-icons/lu";

function BugDuplicates({
    bug,
    masterBugs = [],
    linkedDuplicates = [],
    selectedMasterBug,
    canLinkDuplicate,
    canUnlinkDuplicate,
    duplicateActionLoading = false,
    onMasterBugChange,
    onLinkDuplicate,
    onUnlinkDuplicate,
}) {
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [duplicatesOpen, setDuplicatesOpen] = useState(true);

    const masterBugId =
        typeof bug?.duplicateOf === "object"
            ? bug.duplicateOf?._id
            : bug?.duplicateOf;

    const masterBug =
        typeof bug?.duplicateOf === "object"
            ? bug.duplicateOf
            : null;

    const selectedMasterBugId =
        typeof selectedMasterBug === "object"
            ? selectedMasterBug?._id
            : selectedMasterBug || "";

    const getBugIdentifier = (targetBug) =>
        targetBug?.bugId ||
        targetBug?.issueKey ||
        targetBug?.identifier ||
        (targetBug?._id
            ? `BUG-${String(targetBug._id).slice(-6).toUpperCase()}`
            : "");

    const availableMasterBugs = masterBugs.filter(
        (master) =>
            master?._id !== bug?._id &&
            !master?.isDuplicate
    );

    const selectedBug = availableMasterBugs.find(
        (item) => item._id === selectedMasterBugId
    );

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

    const badgeClass =
        "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-medium capitalize";

    const cardClass =
        "group block w-full min-w-0 rounded-lg border border-[#303030] bg-[#0B0B0B] p-2.5 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-[#454545] hover:bg-[#101010] hover:shadow-lg";

    const renderBugCard = (targetBug) => {
        const identifier = getBugIdentifier(targetBug);

        const status = targetBug?.status || "open";
        const priority = targetBug?.priority || "medium";
        const severity = targetBug?.severity || "medium";

        return (
            <div className={cardClass}>
                <div className="flex items-center justify-between gap-3">
                    <span className="truncate text-xs font-semibold text-[#D4D4D4]">
                        {identifier || "BUG"}
                    </span>

                    <span
                        className={`${badgeClass} ${getStatusClass(status)}`}
                    >
                        {status.replace(/-/g, " ")}
                    </span>
                </div>

                <p className="mt-2 break-words text-sm font-semibold leading-5 text-[#D4D4D4] transition-colors group-hover:text-[#E5E5E5]">
                    {targetBug?.title || "Untitled Bug"}
                </p>

                <div className="mt-1.5 flex items-end justify-between gap-2">
                    <p className="min-w-0 flex-1 line-clamp-2 text-xs leading-relaxed text-[#858585]">
                        {targetBug?.description ||
                            "No description available."}
                    </p>

                    <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
                        <span
                            className={`${badgeClass} ${getPriorityClass(priority)}`}
                        >
                            {priority} Priority
                        </span>

                        <span
                            className={`${badgeClass} ${getSeverityClass(severity)}`}
                        >
                            {severity} Severity
                        </span>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <section className="rounded-lg border border-[#262626] bg-[#0B0B0B] p-4 sm:p-5">
            <div className="mb-5">
                <h2 className="text-sm font-semibold tracking-tight text-[#F5F5F5]">
                    Duplicate Management
                </h2>

                <p className="mt-1 text-xs leading-relaxed text-[#858585]">
                    View and manage duplicate relationships between bugs.
                </p>
            </div>

            {bug?.isDuplicate && (
                <div className="rounded-lg border border-[#262626] bg-[#101010] p-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#A78BFA]/25 bg-[#A78BFA]/10">
                            <FiGitBranch className="h-4 w-4 text-[#A78BFA]" />
                        </div>

                        <div className="min-w-0">
                            <h3 className="text-sm font-semibold text-[#F5F5F5]">
                                This issue is a duplicate
                            </h3>

                            <p className="mt-1 text-xs text-[#858585]">
                                This bug is linked to an original bug.
                            </p>
                        </div>
                    </div>

                    <div className="mt-5">
                        <p className="mb-2 block text-xs font-medium text-[#B0B0B0]">
                            DUPLICATE OF
                        </p>

                        {masterBugId ? (
                            <Link
                                to={`/bugs/${masterBugId}`}
                                className="block rounded-md outline-none focus-visible:ring-1 focus-visible:ring-[#A78BFA]/50"
                            >
                                {renderBugCard(
                                    masterBug || {
                                        _id: masterBugId,
                                        title: "View master bug",
                                    }
                                )}
                            </Link>
                        ) : (
                            <p className="rounded-md border border-[#262626] bg-[#101010] p-3 text-xs text-[#858585]">
                                Master bug information is unavailable.
                            </p>
                        )}
                    </div>

                    {canUnlinkDuplicate && masterBugId && (
                        <div className="mt-4 flex justify-end">
                            <button
                                type="button"
                                onClick={onUnlinkDuplicate}
                                disabled={duplicateActionLoading}
                                className="inline-flex items-center justify-center rounded-md border border-[#303030] bg-[#101010] px-4 py-2.5 text-xs font-medium text-[#A3A3A3] transition-colors hover:border-[#404040] hover:bg-[#171717] hover:text-[#E5E5E5] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {duplicateActionLoading
                                    ? "Please wait..."
                                    : "Unlink"}
                            </button>
                        </div>
                    )}
                </div>
            )}

            {!bug?.isDuplicate && (
                <div className="rounded-lg border border-[#262626] bg-[#101010] p-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#A78BFA]/25 bg-[#A78BFA]/10">
                            <FiGitBranch className="h-4 w-4 text-[#A78BFA]" />
                        </div>

                        <div className="min-w-0">
                            <h3 className="text-sm font-semibold text-[#F5F5F5]">
                                Original Bug
                            </h3>

                            <p className="mt-1 text-xs text-[#858585]">
                                Manage bugs linked as duplicates of this issue.
                            </p>
                        </div>
                    </div>

                    <div className="mt-5 rounded-lg border border-[#262626] bg-[#0B0B0B] p-3">
                        <label className="mb-2 block text-xs font-medium text-[#B0B0B0]">
                            Select Master Bug
                        </label>

                        <p className="mb-2 text-xs text-[#737373]">
                            Select a bug to make this issue its duplicate.
                        </p>

                        <div className="relative">
                            <button
                                type="button"
                                onClick={() =>
                                    setDropdownOpen((open) => !open)
                                }
                                disabled={duplicateActionLoading}
                                className={`flex w-full items-center justify-between gap-3 rounded-md border bg-[#101010] px-3 py-2.5 text-xs text-[#D4D4D4] outline-none transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${dropdownOpen
                                        ? "border-[#505050] bg-[#151515]"
                                        : "border-[#262626] hover:border-[#404040] hover:bg-[#151515]"
                                    }`}
                            >
                                <span className="min-w-0 flex-1 truncate text-left">
                                    {selectedBug
                                        ? `${selectedBug.title || "Untitled Bug"} (${getBugIdentifier(selectedBug) || "BUG"})`
                                        : "Select a bug"}
                                </span>

                                <FiChevronDown
                                    className={`h-4 w-4 shrink-0 text-[#737373] transition-transform duration-200 ${dropdownOpen ? "rotate-180" : ""
                                        }`}
                                />
                            </button>

                            {dropdownOpen && (
                                <div className="absolute left-0 right-0 z-50 mt-2 max-h-60 overflow-y-auto rounded-md border border-[#303030] bg-[#111111] p-1.5 shadow-[0_12px_35px_rgba(0,0,0,0.55)] custom-scrollbar">
                                    {availableMasterBugs.length > 0 ? (
                                        availableMasterBugs.map((master) => {
                                            const isSelected =
                                                master._id === selectedMasterBugId;

                                            return (
                                                <button
                                                    key={master._id}
                                                    type="button"
                                                    onClick={() => {
                                                        onMasterBugChange?.(
                                                            master._id
                                                        );
                                                        setDropdownOpen(false);
                                                    }}
                                                    className={`flex w-full items-center justify-between gap-3 rounded-md px-3 py-2.5 text-left transition-colors ${isSelected
                                                            ? "bg-[#1C1C1C] text-[#F5F5F5]"
                                                            : "text-[#858585] hover:bg-[#1A1A1A]"
                                                        }`}
                                                >
                                                    <span className="min-w-0 flex-1 truncate text-xs font-medium leading-5">
                                                        {master.title || "Untitled Bug"} (
                                                        {getBugIdentifier(master) || "BUG"})
                                                    </span>

                                                    {isSelected && (
                                                        <FiCheck className="h-4 w-4 shrink-0 text-[#F5F5F5]" />
                                                    )}
                                                </button>
                                            );
                                        })
                                    ) : (
                                        <p className="px-3 py-3 text-xs text-[#737373]">
                                            No eligible bugs available.
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="mt-3 flex justify-end">
                            <button
                                type="button"
                                onClick={onLinkDuplicate}
                                disabled={
                                    !canLinkDuplicate ||
                                    !selectedMasterBugId ||
                                    duplicateActionLoading
                                }
                                className="inline-flex items-center justify-center rounded-md border border-[#303030] bg-[#101010] px-4 py-2.5 text-xs font-medium text-[#A3A3A3] transition-colors hover:border-[#404040] hover:bg-[#171717] hover:text-[#E5E5E5] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                {duplicateActionLoading
                                    ? "Please wait..."
                                    : "Set as Master"}
                            </button>
                        </div>
                    </div>

                    <div className="mt-5 rounded-lg border border-[#262626] bg-[#0B0B0B] p-3">
                        <button
                            type="button"
                            onClick={() =>
                                setDuplicatesOpen((open) => !open)
                            }
                            className="flex w-full items-center justify-between gap-3 text-left"
                        >
                            <span className="text-xs font-medium text-[#B0B0B0]">
                                Linked Duplicates
                            </span>

                            <span className="flex shrink-0 items-center gap-2">
                                <FiGitBranch className="h-4 w-4 text-[#A78BFA]" />

                                <span className="text-[10px] font-medium text-[#A78BFA]">
                                    {linkedDuplicates.length}{" "}
                                    {linkedDuplicates.length === 1
                                        ? "Duplicate"
                                        : "Duplicates"}
                                </span>

                                <FiChevronDown
                                    className={`h-4 w-4 text-[#737373] transition-transform ${duplicatesOpen ? "rotate-180" : ""
                                        }`}
                                />
                            </span>
                        </button>

                        {duplicatesOpen && (
                            <div className="mt-3">
                                {linkedDuplicates.length === 0 ? (
                                    <div className="rounded-md border border-[#262626] bg-[#101010] px-4 py-6 text-center">
                                        <LuSearchX className="mx-auto mb-2 h-5 w-5 text-[#737373]" />

                                        <p className="text-xs font-medium text-[#D4D4D4]">
                                            No linked duplicates
                                        </p>

                                        <p className="mt-1 text-xs text-[#737373]">
                                            Duplicate bugs linked to this issue will appear here.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="max-h-[320px] space-y-2 overflow-y-auto px-1 pt-1 custom-scrollbar">
                                        {linkedDuplicates.map((duplicate) => (
                                            <Link
                                                key={duplicate._id}
                                                to={`/bugs/${duplicate._id}`}
                                                className="block rounded-md outline-none focus-visible:ring-1 focus-visible:ring-[#A78BFA]/50"
                                            >
                                                {renderBugCard(duplicate)}
                                            </Link>
                                        ))}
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

export default BugDuplicates;