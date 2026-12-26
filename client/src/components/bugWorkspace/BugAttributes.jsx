import { useEffect, useRef, useState } from "react";
import {
    LuChevronDown,
    LuCheck,
    LuUserRoundMinus,
} from "react-icons/lu";

function CustomDropdown({
    value,
    onChange,
    options,
    disabled = false,
}) {
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [highlightedIndex, setHighlightedIndex] = useState(0);
    const [dropUp, setDropUp] = useState(false);

    const dropdownRef = useRef(null);
    const triggerRef = useRef(null);

    const selectedOption = options.find(
        (option) => option.value === value
    );

    const selectedIndex = options.findIndex(
        (option) => option.value === value
    );

    const closeDropdown = () => {
        setDropdownOpen(false);
    };

    const openDropdown = (index = 0) => {
        if (options.length === 0 || disabled) return;

        const trigger = triggerRef.current;

        if (trigger) {
            const rect = trigger.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            const spaceAbove = rect.top;

            const estimatedHeight = Math.min(
                options.length * 40 + 12,
                240
            );

            setDropUp(
                spaceBelow < estimatedHeight &&
                spaceAbove > spaceBelow
            );
        }

        setHighlightedIndex(
            index >= 0 && index < options.length ? index : 0
        );

        setDropdownOpen(true);
    };

    const selectOption = (option) => {
        onChange(option.value);
        closeDropdown();
    };

    const handleTriggerKeyDown = (e) => {
        if (disabled || options.length === 0) return;

        if (e.key === "ArrowDown") {
            e.preventDefault();

            if (!dropdownOpen) {
                openDropdown(
                    selectedIndex >= 0 ? selectedIndex : 0
                );
            } else {
                setHighlightedIndex((current) =>
                    current >= options.length - 1
                        ? 0
                        : current + 1
                );
            }
        }

        if (e.key === "ArrowUp") {
            e.preventDefault();

            if (!dropdownOpen) {
                openDropdown(
                    selectedIndex >= 0
                        ? selectedIndex
                        : options.length - 1
                );
            } else {
                setHighlightedIndex((current) =>
                    current <= 0
                        ? options.length - 1
                        : current - 1
                );
            }
        }

        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();

            if (!dropdownOpen) {
                openDropdown(
                    selectedIndex >= 0 ? selectedIndex : 0
                );
            } else {
                const option = options[highlightedIndex];

                if (option) {
                    selectOption(option);
                }
            }
        }

        if (e.key === "Escape" && dropdownOpen) {
            e.preventDefault();
            closeDropdown();
        }
    };

    useEffect(() => {
        if (!dropdownOpen) return;

        const handleOutsideClick = (e) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(e.target)
            ) {
                closeDropdown();
            }
        };

        const handleEscape = (e) => {
            if (e.key === "Escape") {
                closeDropdown();
                triggerRef.current?.focus();
            }
        };

        document.addEventListener("mousedown", handleOutsideClick);
        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
            document.removeEventListener("keydown", handleEscape);
        };
    }, [dropdownOpen]);

    return (
        <div
            ref={dropdownRef}
            className="relative w-full"
        >
            <button
                ref={triggerRef}
                type="button"
                disabled={disabled}
                onClick={() => {
                    if (dropdownOpen) {
                        closeDropdown();
                    } else {
                        openDropdown(
                            selectedIndex >= 0 ? selectedIndex : 0
                        );
                    }
                }}
                onKeyDown={handleTriggerKeyDown}
                aria-haspopup="listbox"
                aria-expanded={dropdownOpen}
                className={`flex w-full items-center justify-between gap-3 rounded-md border bg-[#101010] px-3 py-2.5 text-xs text-[#D4D4D4] outline-none transition-colors ${disabled
                    ? "cursor-not-allowed border-[#262626] bg-[#141414] text-[#737373]"
                    : dropdownOpen
                        ? "border-[#505050] bg-[#151515]"
                        : "border-[#262626] hover:border-[#404040] hover:bg-[#151515]"
                    }`}
            >
                <span className="min-w-0 truncate text-left">
                    {selectedOption?.label || "Select an option"}
                </span>

                <LuChevronDown
                    className={`h-4 w-4 shrink-0 text-[#737373] transition-transform duration-200 ${dropdownOpen ? "rotate-180" : ""
                        }`}
                />
            </button>

            {dropdownOpen && (
                <div
                    role="listbox"
                    className={`absolute left-0 right-0 z-50 max-h-60 overflow-y-auto rounded-md border border-[#303030] bg-[#111111] p-1.5 shadow-[0_12px_35px_rgba(0,0,0,0.55)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${dropUp ? "bottom-full mb-2" : "top-full mt-2"
                        }`}
                >
                    {options.map((option, index) => {
                        const isSelected = option.value === value;
                        const isHighlighted = index === highlightedIndex;

                        return (
                            <button
                                key={option.value}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                onMouseEnter={() => setHighlightedIndex(index)}
                                onClick={() => selectOption(option)}
                                className={`flex w-full items-center justify-between gap-3 rounded-md px-3 py-2.5 text-left text-xs transition-colors ${isHighlighted
                                    ? "bg-[#1C1C1C]"
                                    : "hover:bg-[#1A1A1A]"
                                    } ${isSelected
                                        ? "text-[#F5F5F5]"
                                        : "text-[#A3A3A3]"
                                    }`}
                            >
                                <span className="min-w-0 truncate">
                                    {option.label}
                                </span>

                                {isSelected && (
                                    <LuCheck className="h-4 w-4 shrink-0 text-[#D4D4D4]" />
                                )}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

function BugAttributes({
    status,
    priority,
    severity,
    dueDate,
    assignees = [],
    projectMembers = [],
    currentUser,
    canEdit,
    canManageAssignees,
    statusDisabled = false,
    saveInProgress = false,
    savingAttributes = false,
    attributesConflict = false,
    attributesConflictMessage = "",
    onKeepAttributeChanges,
    onDiscardAttributeChanges,
    onSaveAttributes,
    onAttributeChange,
    onAssigneeToggle,
    onUnassignMe,
}) {
    const isSaving = saveInProgress || savingAttributes;

    const isAssignedToMe = assignees.some((assignee) => {
        const assigneeId =
            typeof assignee === "object"
                ? assignee._id || assignee.id
                : assignee;

        return assigneeId?.toString() === currentUser?._id?.toString();
    });

    const statusOptions = [
        { value: "open", label: "Open" },
        { value: "investigating", label: "Investigating" },
        { value: "in-progress", label: "In Progress" },
        { value: "fixed", label: "Fixed" },
        { value: "verifying", label: "Verifying" },
        { value: "resolved", label: "Resolved" },
    ];

    const priorityOptions = [
        { value: "low", label: "Low" },
        { value: "medium", label: "Medium" },
        { value: "high", label: "High" },
        { value: "urgent", label: "Urgent" },
    ];

    const severityOptions = [
        { value: "low", label: "Low" },
        { value: "medium", label: "Medium" },
        { value: "high", label: "High" },
        { value: "critical", label: "Critical" },
    ];

    const isUserAssigned = (userId) =>
        assignees.some((assignee) => {
            const assigneeId =
                typeof assignee === "object"
                    ? assignee._id || assignee.id
                    : assignee;

            return assigneeId?.toString() === userId?.toString();
        });

    const inputClass =
        "w-full rounded-md border border-[#262626] bg-[#101010] px-3 py-2.5 text-xs text-[#E5E5E5] outline-none transition-colors focus:border-[#525252] disabled:cursor-not-allowed disabled:bg-[#141414] disabled:text-[#737373]";

    const labelClass =
        "mb-2 block text-xs font-medium text-[#B0B0B0]";

    return (
        <form
            onSubmit={onSaveAttributes}
            className="flex h-full min-w-0 w-full flex-col rounded-lg border border-[#262626] bg-[#0B0B0B] p-4 sm:p-5"
        >
            <div className="mb-6">
                <h2 className="text-sm font-semibold tracking-tight text-[#F5F5F5]">
                    Bug Attributes
                </h2>

                <p className="mt-1 text-xs leading-relaxed text-[#858585]">
                    Manage the status, priority, severity, due date and assignees.
                </p>
            </div>

            <div className="space-y-5">
                <div>
                    <label className={labelClass}>Status</label>

                    <CustomDropdown
                        value={status || "open"}
                        onChange={(value) => onAttributeChange("status", value)}
                        options={statusOptions}
                        disabled={!canEdit || statusDisabled || isSaving}
                    />
                </div>

                <div>
                    <label className={labelClass}>Priority</label>

                    <CustomDropdown
                        value={priority || "medium"}
                        onChange={(value) => onAttributeChange("priority", value)}
                        options={priorityOptions}
                        disabled={!canEdit || isSaving}
                    />
                </div>

                <div>
                    <label className={labelClass}>Severity</label>

                    <CustomDropdown
                        value={severity || "medium"}
                        onChange={(value) => onAttributeChange("severity", value)}
                        options={severityOptions}
                        disabled={!canEdit || isSaving}
                    />
                </div>

                <div>
                    <label className={labelClass}>Due Date</label>

                    <input
                        type="date"
                        value={dueDate || ""}
                        onChange={(e) => onAttributeChange("dueDate", e.target.value)}
                        disabled={!canEdit || isSaving}
                        className={`${inputClass} [color-scheme:dark]`}
                    />
                </div>
            </div>

            <div className="mt-6 flex min-h-0 flex-1 flex-col">
                <div className="mb-3 shrink-0">
                    <h3 className={labelClass}>
                        Assignees
                    </h3>

                    <p className="mt-1 text-xs text-[#737373]">
                        Assign team members to work on this bug.
                    </p>
                </div>

                {!canManageAssignees && (
                    <p className="mb-3 shrink-0 text-xs text-[#737373]">
                        You don't have permission to manage assignees.
                    </p>
                )}

                <div className="max-h-56 min-h-0 space-y-2 overflow-y-auto pr-1 custom-scrollbar">
                    {projectMembers.map((member) => {
                        const memberId = member._id;
                        const checked = isUserAssigned(memberId);

                        return (
                            <label
                                key={memberId}
                                className={`flex items-center gap-3 rounded-md border border-[#262626] bg-[#101010] px-3 py-2.5 transition-colors ${canManageAssignees && !isSaving
                                    ? "cursor-pointer hover:border-[#383838] hover:bg-[#141414]"
                                    : "cursor-not-allowed opacity-60"
                                    }`}
                            >
                                <input
                                    type="checkbox"
                                    checked={checked}
                                    disabled={!canManageAssignees || isSaving}
                                    onChange={() => onAssigneeToggle(memberId)}
                                    className="h-4 w-4 shrink-0 rounded accent-white focus:ring-[#404040]"
                                />

                                <span className="min-w-0 flex-1 truncate text-xs font-medium text-[#D4D4D4]">
                                    {member.name || member.username || member.email}
                                </span>

                                {memberId?.toString() === currentUser?._id?.toString() && (
                                    <span className="shrink-0 rounded-md border border-[#303030] bg-[#171717] px-2 py-1 text-[10px] font-medium text-[#A3A3A3]">
                                        You
                                    </span>
                                )}
                            </label>
                        );
                    })}

                    {projectMembers.length === 0 && (
                        <p className="rounded-md border border-dashed border-[#262626] px-3 py-4 text-center text-xs text-[#737373]">
                            No project members found.
                        </p>
                    )}
                </div>

                {onUnassignMe && (
                    <button
                        type="button"
                        onClick={onUnassignMe}
                        disabled={isSaving || !isAssignedToMe}
                        className="mt-3 inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-md border border-[#303030] bg-[#101010] px-3 py-2.5 text-xs font-medium text-[#A3A3A3] transition-colors hover:border-[#404040] hover:bg-[#171717] hover:text-[#E5E5E5] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <LuUserRoundMinus className="h-4 w-4" />
                        Unassign Myself
                    </button>
                )}
            </div>

            {attributesConflict && (
                <div className="mt-5 shrink-0 rounded-lg border border-[#383838] bg-[#101010] p-4">
                    <h3 className="text-sm font-semibold text-[#F5F5F5]">
                        Changes Conflict
                    </h3>

                    <p className="mt-1.5 text-xs leading-relaxed text-[#858585]">
                        {attributesConflictMessage ||
                            "One or more attributes were changed by another teammate. Review the latest values before continuing."}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={onKeepAttributeChanges}
                            disabled={isSaving}
                            className="rounded-md bg-[#E5E5E5] px-3.5 py-2 text-xs font-semibold text-[#111111] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Keep My Changes
                        </button>

                        <button
                            type="button"
                            onClick={onDiscardAttributeChanges}
                            disabled={isSaving}
                            className="rounded-md border border-[#303030] bg-[#141414] px-3.5 py-2 text-xs font-medium text-[#D4D4D4] transition-colors hover:border-[#454545] hover:bg-[#1D1D1D] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Discard My Changes
                        </button>
                    </div>
                </div>
            )}

            {canEdit && (
                <div className="mt-auto flex shrink-0 justify-end pt-4">
                    <button
                        type="submit"
                        disabled={isSaving}
                        className="inline-flex w-full items-center justify-center rounded-md bg-[#E5E5E5] px-4 py-2.5 text-xs font-semibold text-[#111111] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                        {savingAttributes
                            ? "Saving..."
                            : "Save Bug Attributes"}
                    </button>
                </div>
            )}
        </form>
    );
}

export default BugAttributes;