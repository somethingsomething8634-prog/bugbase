import { useEffect, useRef, useState } from "react";
import { FiRepeat, FiChevronDown, FiCheck } from "react-icons/fi";
import { LuUsers } from "react-icons/lu";

function ProjectAccess({
    project,
    isOwner,
    selectedOwnerId,
    setSelectedOwnerId,
    eligibleOwners,
    getUserId,
    transferring,
    leaving,
    onTransferOwnership,
    onLeaveProject,
}) {
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(0);
    const [dropUp, setDropUp] = useState(false);

    const dropdownRef = useRef(null);
    const triggerRef = useRef(null);

    const selectedOwner = eligibleOwners.find(
        (member) => getUserId(member) === selectedOwnerId
    );

    const isDropdownDisabled =
        transferring || eligibleOwners.length === 0;

    const closeDropdown = () => setDropdownOpen(false);

    const openDropdown = (index = 0) => {
        if (isDropdownDisabled) return;

        const trigger = triggerRef.current;

        if (trigger) {
            const rect = trigger.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            const spaceAbove = rect.top;
            const estimatedHeight = Math.min(
                eligibleOwners.length * 64 + 8,
                240
            );

            setDropUp(
                spaceBelow < estimatedHeight && spaceAbove > spaceBelow
            );
        }

        setActiveIndex(index);
        setDropdownOpen(true);
    };

    const getSelectedIndex = () => {
        const index = eligibleOwners.findIndex(
            (member) => getUserId(member) === selectedOwnerId
        );

        return index >= 0 ? index : 0;
    };

    const handleDropdownKeyDown = (e) => {
        if (isDropdownDisabled) return;

        if (e.key === "ArrowDown") {
            e.preventDefault();

            if (!dropdownOpen) {
                openDropdown(getSelectedIndex());
            } else {
                setActiveIndex((prev) =>
                    prev >= eligibleOwners.length - 1 ? 0 : prev + 1
                );
            }
        }

        if (e.key === "ArrowUp") {
            e.preventDefault();

            if (!dropdownOpen) {
                openDropdown(
                    selectedOwnerId
                        ? getSelectedIndex()
                        : eligibleOwners.length - 1
                );
            } else {
                setActiveIndex((prev) =>
                    prev <= 0 ? eligibleOwners.length - 1 : prev - 1
                );
            }
        }

        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();

            if (!dropdownOpen) {
                openDropdown(getSelectedIndex());
            } else {
                const member = eligibleOwners[activeIndex];

                if (member) {
                    setSelectedOwnerId(getUserId(member));
                    closeDropdown();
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
        <section className="min-w-0 rounded-lg border border-[#262626] bg-[#0B0B0B] p-4 sm:p-5">
            {isOwner ? (
                <div className="space-y-4">
                    <div>
                        <h2 className="text-sm font-semibold tracking-tight text-[#F5F5F5]">
                            Transfer Ownership
                        </h2>

                        <p className="mt-1 text-xs leading-relaxed text-[#858585]">
                            Transfer project ownership to another member. You
                            will become a Member.
                        </p>
                    </div>

                    <div ref={dropdownRef} className="relative">
                        <button
                            ref={triggerRef}
                            type="button"
                            disabled={isDropdownDisabled}
                            onClick={() => {
                                if (dropdownOpen) {
                                    closeDropdown();
                                } else {
                                    openDropdown(getSelectedIndex());
                                }
                            }}
                            onKeyDown={handleDropdownKeyDown}
                            aria-haspopup="listbox"
                            aria-expanded={dropdownOpen}
                            className={`flex w-full items-center justify-between gap-3 rounded-md border bg-[#101010] px-3 py-2.5 text-left text-sm outline-none transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${dropdownOpen
                                    ? "border-[#666666] ring-1 ring-[#404040]"
                                    : "border-[#262626] hover:border-[#404040] focus:border-[#666666] focus:ring-1 focus:ring-[#404040]"
                                }`}
                        >
                            <span
                                className={`truncate ${selectedOwner
                                        ? "text-[#D4D4D4]"
                                        : "text-[#737373]"
                                    }`}
                            >
                                {selectedOwner
                                    ? `${selectedOwner.name} (${selectedOwner.email})`
                                    : eligibleOwners.length === 0
                                        ? "No eligible members available"
                                        : "Select a project member"}
                            </span>

                            <FiChevronDown
                                className={`h-4 w-4 shrink-0 text-[#737373] transition-transform ${dropdownOpen ? "rotate-180" : ""
                                    }`}
                            />
                        </button>

                        {dropdownOpen && (
                            <div
                                role="listbox"
                                aria-label="Project member for ownership transfer"
                                className={`custom-scrollbar absolute left-0 right-0 z-30 max-h-60 overflow-y-auto rounded-md border border-[#262626] bg-[#101010] p-1 shadow-xl ${dropUp
                                        ? "bottom-full mb-2"
                                        : "top-full mt-2"
                                    }`}
                            >
                                {eligibleOwners.map((member, index) => {
                                    const memberId = getUserId(member);
                                    const isSelected =
                                        memberId === selectedOwnerId;

                                    return (
                                        <button
                                            key={memberId}
                                            type="button"
                                            role="option"
                                            aria-selected={isSelected}
                                            onMouseEnter={() =>
                                                setActiveIndex(index)
                                            }
                                            onClick={() => {
                                                setSelectedOwnerId(memberId);
                                                closeDropdown();
                                            }}
                                            className={`flex w-full items-center justify-between gap-3 rounded px-3 py-2.5 text-left transition-colors ${index === activeIndex
                                                    ? "bg-[#1A1A1A]"
                                                    : "hover:bg-[#171717]"
                                                }`}
                                        >
                                            <span className="min-w-0">
                                                <span className="block truncate text-sm font-medium text-[#E5E5E5]">
                                                    {member.name}
                                                </span>

                                                <span className="block truncate text-xs text-[#737373]">
                                                    {member.email}
                                                </span>
                                            </span>

                                            {isSelected && (
                                                <FiCheck className="h-4 w-4 shrink-0 text-[#F5F5F5]" />
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end pt-1">
                        <button
                            type="button"
                            onClick={onTransferOwnership}
                            disabled={
                                !selectedOwnerId ||
                                transferring ||
                                eligibleOwners.length === 0
                            }
                            className="inline-flex items-center gap-2 rounded-md bg-[#E5E5E5] px-3.5 py-2 text-xs font-semibold text-[#111111] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#737373] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <FiRepeat className="h-3.5 w-3.5" />
                            {transferring
                                ? "Transferring..."
                                : "Transfer Ownership"}
                        </button>
                    </div>
                </div>
            ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                        <h2 className="text-sm font-semibold tracking-tight text-[#F5F5F5]">
                            Leave this workspace
                        </h2>

                        <p className="mt-1 text-xs leading-relaxed text-[#858585]">
                            Your bugs, comments and activity history will
                            remain.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onLeaveProject}
                        disabled={leaving}
                        className="inline-flex shrink-0 items-center gap-2 rounded-md border border-[#383838] bg-[#101010] px-3 py-2 text-xs font-medium text-[#B0B0B0] transition-colors hover:border-[#555555] hover:bg-[#1A1A1A] hover:text-[#F5F5F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#555555] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <LuUsers className="h-3.5 w-3.5" />
                        {leaving ? "Leaving..." : "Leave Workspace"}
                    </button>
                </div>
            )}
        </section>
    );
}

export default ProjectAccess;