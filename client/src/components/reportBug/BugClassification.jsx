import { useEffect, useRef, useState } from "react";
import { LuChevronDown, LuCheck } from "react-icons/lu";

function CustomDropdown({
    value,
    onChange,
    options,
    className = "",
    label,
}) {
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [highlightedIndex, setHighlightedIndex] = useState(0);
    const [dropUp, setDropUp] = useState(false);

    const dropdownRef = useRef(null);
    const triggerRef = useRef(null);
    const optionRefs = useRef([]);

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
        const trigger = triggerRef.current;

        if (trigger) {
            const rect = trigger.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            const spaceAbove = rect.top;

            const estimatedHeight = Math.min(
                options.length * 44 + 12,
                240
            );

            const shouldOpenUp =
                spaceBelow < estimatedHeight &&
                spaceAbove > spaceBelow;

            setDropUp(shouldOpenUp);
        }

        setHighlightedIndex(
            index >= 0 && index < options.length ? index : 0
        );

        setDropdownOpen(true);
    };

    const selectOption = (option) => {
        onChange(option.value);
        closeDropdown();
        triggerRef.current?.focus();
    };

    const handleTriggerKeyDown = (e) => {
        if (e.key === "ArrowDown") {
            e.preventDefault();

            if (!dropdownOpen) {
                openDropdown(selectedIndex >= 0 ? selectedIndex : 0);
            } else {
                setHighlightedIndex((current) =>
                    current >= options.length - 1 ? 0 : current + 1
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
                    current <= 0 ? options.length - 1 : current - 1
                );
            }
        }

        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();

            if (!dropdownOpen) {
                openDropdown(selectedIndex >= 0 ? selectedIndex : 0);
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

    useEffect(() => {
        if (!dropdownOpen) return;

        optionRefs.current[highlightedIndex]?.scrollIntoView({
            block: "nearest",
        });
    }, [dropdownOpen, highlightedIndex]);

    return (
        <div
            ref={dropdownRef}
            className={`relative w-full ${className}`}
        >
            <button
                ref={triggerRef}
                type="button"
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
                aria-label={label}
                className={`flex w-full items-center justify-between gap-3 rounded-md border bg-[#101010] px-3 py-2.5 text-sm text-[#D4D4D4] outline-none transition-all duration-200 hover:bg-[#151515] focus-visible:ring-1 focus-visible:ring-[#555555] ${dropdownOpen
                        ? "border-[#505050]"
                        : "border-[#262626] hover:border-[#404040]"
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
                    aria-label={label}
                    className={`custom-scrollbar absolute left-0 right-0 z-50 max-h-60 overflow-y-auto rounded-lg border border-[#303030] bg-[#111111] p-1.5 shadow-[0_12px_35px_rgba(0,0,0,0.55)] ${dropUp ? "bottom-full mb-2" : "top-full mt-2"
                        }`}
                >
                    {options.map((option, index) => {
                        const isSelected = option.value === value;
                        const isHighlighted =
                            index === highlightedIndex;

                        return (
                            <button
                                key={option.value}
                                ref={(el) => {
                                    optionRefs.current[index] = el;
                                }}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                onMouseEnter={() =>
                                    setHighlightedIndex(index)
                                }
                                onClick={() => selectOption(option)}
                                className={`flex w-full items-center justify-between gap-3 rounded-md px-3 py-2.5 text-left text-sm transition-colors ${isHighlighted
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

const BugClassification = ({
    priority,
    setPriority,
    severity,
    setSeverity,
    status,
    setStatus,
    fieldClass,
    labelClass,
}) => {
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

    const statusOptions = [
        { value: "open", label: "Open" },
        { value: "investigating", label: "Investigating" },
        { value: "in-progress", label: "In Progress" },
        { value: "fixed", label: "Fixed" },
        { value: "verifying", label: "Verifying" },
        { value: "resolved", label: "Resolved" },
    ];

    return (
        <div className="space-y-5">
            <div className="space-y-1">
                <h2 className="text-base font-semibold tracking-tight text-[#F5F5F5]">
                    Bug Classification
                </h2>

                <p className="text-sm leading-relaxed text-[#8A8A8A]">
                    Set the priority, severity and current status of this bug.
                </p>
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-3">
                <div className="min-w-0">
                    <label className={labelClass}>
                        Priority
                    </label>

                    <CustomDropdown
                        label="Priority"
                        value={priority}
                        onChange={setPriority}
                        options={priorityOptions}
                    />
                </div>

                <div className="min-w-0">
                    <label className={labelClass}>
                        Severity
                    </label>

                    <CustomDropdown
                        label="Severity"
                        value={severity}
                        onChange={setSeverity}
                        options={severityOptions}
                    />
                </div>

                <div className="min-w-0">
                    <label className={labelClass}>
                        Status
                    </label>

                    <CustomDropdown
                        label="Status"
                        value={status}
                        onChange={setStatus}
                        options={statusOptions}
                    />
                </div>
            </div>
        </div>
    );
};

export default BugClassification;