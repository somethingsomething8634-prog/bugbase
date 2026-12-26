import { useEffect, useRef, useState } from "react";
import { LuChevronDown, LuCheck } from "react-icons/lu";
import { FiSearch } from "react-icons/fi";

function CustomDropdown({
    value,
    onChange,
    options,
    className = ""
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
        const trigger = triggerRef.current;

        if (trigger) {
            const rect = trigger.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            const spaceAbove = rect.top;

            const estimatedHeight = Math.min(
                options.length * 44 + 12,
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
        if (e.key === "ArrowDown") {
            e.preventDefault();

            if (!dropdownOpen) {
                openDropdown(
                    selectedIndex >= 0 ? selectedIndex : 0
                );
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
                className={`flex min-h-10 w-full items-center justify-between gap-3 rounded-md border bg-[#101010] px-3 text-sm text-[#D4D4D4] outline-none transition-colors ${dropdownOpen
                        ? "border-[#505050]"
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
                    className={`absolute left-0 right-0 z-50 max-h-60 overflow-y-auto rounded-lg border border-[#303030] bg-[#111111] p-1.5 shadow-[0_12px_35px_rgba(0,0,0,0.55)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${dropUp ? "bottom-full mb-2" : "top-full mt-2"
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

function BrowseBugsFilters({
    search,
    setSearch,
    onSearch,
    statusFilter,
    setStatusFilter,
    priorityFilter,
    setPriorityFilter,
    severityFilter,
    setSeverityFilter,
    duplicateType,
    setDuplicateType,
    sortOrder,
    setSortOrder,
    onClearAll
}) {
    const fieldClass =
        "min-h-10 w-full min-w-0 rounded-md border border-[#262626] bg-[#101010] px-3.5 text-sm text-[#D4D4D4] outline-none transition-colors placeholder:text-[#606060] hover:border-[#353535] focus:border-[#505050] focus:ring-1 focus:ring-[#404040]";

    const labelClass =
        "mb-2 block text-xs font-medium text-[#A3A3A3]";

    const statusOptions = [
        { value: "", label: "All Statuses" },
        { value: "open", label: "Open" },
        { value: "investigating", label: "Investigating" },
        { value: "in-progress", label: "In Progress" },
        { value: "fixed", label: "Fixed" },
        { value: "verifying", label: "Verifying" },
        { value: "resolved", label: "Resolved" }
    ];

    const priorityOptions = [
        { value: "", label: "All Priorities" },
        { value: "low", label: "Low" },
        { value: "medium", label: "Medium" },
        { value: "high", label: "High" },
        { value: "urgent", label: "Urgent" }
    ];

    const severityOptions = [
        { value: "", label: "All Severities" },
        { value: "low", label: "Low" },
        { value: "medium", label: "Medium" },
        { value: "high", label: "High" },
        { value: "critical", label: "Critical" }
    ];

    const duplicateOptions = [
        { value: "all", label: "All Bugs" },
        { value: "original", label: "Original Bugs" },
        { value: "duplicate", label: "Duplicate Bugs" }
    ];

    const sortOptions = [
        { value: "newest", label: "Newest First" },
        { value: "oldest", label: "Oldest First" }
    ];

    return (
        <section className="min-w-0 rounded-lg border border-[#262626] bg-[#0B0B0B] p-4 sm:p-5">
            <div className="mb-5">
                <h2 className="text-base font-semibold tracking-tight text-[#F5F5F5]">
                    Search & Filter Bugs
                </h2>

                <p className="mt-1 text-sm text-[#737373]">
                    Find the bugs you're looking for.
                </p>
            </div>

            <form
                onSubmit={onSearch}
                className="flex min-w-0 flex-col gap-2 sm:flex-row"
            >
                <div className="relative min-w-0 flex-1">
                    <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666666]" />

                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        spellCheck={false}
                        placeholder="Search using keywords or Bug ID"
                        aria-label="Search bugs using keywords or Bug ID"
                        className={`${fieldClass} pl-10`}
                    />
                </div>

                <button
                    type="submit"
                    className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-md border border-[#E5E5E5] bg-[#E5E5E5] px-5 text-sm font-semibold text-[#0B0B0B] transition-colors hover:border-white hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0B]"
                >
                    <FiSearch className="h-4 w-4" />
                    Search
                </button>
            </form>

            <div className="mt-5 grid min-w-0 grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="min-w-0">
                    <label className={labelClass}>Status</label>
                    <CustomDropdown
                        value={statusFilter}
                        onChange={setStatusFilter}
                        options={statusOptions}
                    />
                </div>

                <div className="min-w-0">
                    <label className={labelClass}>Priority</label>
                    <CustomDropdown
                        value={priorityFilter}
                        onChange={setPriorityFilter}
                        options={priorityOptions}
                    />
                </div>

                <div className="min-w-0">
                    <label className={labelClass}>Severity</label>
                    <CustomDropdown
                        value={severityFilter}
                        onChange={setSeverityFilter}
                        options={severityOptions}
                    />
                </div>

                <div className="min-w-0">
                    <label className={labelClass}>Duplicate Bugs</label>
                    <CustomDropdown
                        value={duplicateType}
                        onChange={setDuplicateType}
                        options={duplicateOptions}
                    />
                </div>
            </div>

            <div className="mt-5 flex flex-col gap-4 border-t border-[#262626] pt-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="w-full sm:max-w-[240px]">
                    <label className={labelClass}>Sort By</label>
                    <CustomDropdown
                        value={sortOrder}
                        onChange={setSortOrder}
                        options={sortOptions}
                    />
                </div>

                <button
                    type="button"
                    onClick={onClearAll}
                    className="inline-flex min-h-10 items-center justify-center rounded-md border border-[#303030] bg-[#101010] px-4 text-sm font-medium text-[#A3A3A3] transition-colors hover:border-[#454545] hover:bg-[#171717] hover:text-[#F5F5F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#737373] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0B]"
                >
                    Clear All
                </button>
            </div>
        </section>
    );
}

export default BrowseBugsFilters;