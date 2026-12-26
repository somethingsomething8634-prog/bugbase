
import { useNavigate } from "react-router-dom";
import { LuGitBranch, LuClock } from "react-icons/lu";

function BrowseBugCard({ bug, getLinkedDuplicateCount }) {
    const navigate = useNavigate();

    const isDuplicate = Boolean(
        bug.isDuplicate || bug.duplicateOf
    );

    const statusStyles = {
        open: "bg-[#241313] text-[#FF7B72]",
        investigating: "bg-[#0D1B2B] text-[#79C0FF]",
        "in-progress": "bg-[#0A2020] text-[#56D6C9]",
        fixed: "bg-[#102116] text-[#3FB950]",
        verifying: "bg-[#1B1228] text-[#BC8CFF]",
        resolved: "bg-[#102019] text-[#56D364]"
    };

    const priorityStyles = {
        low: "bg-[#191D22] text-[#8B949E]",
        medium: "bg-[#0D1B2B] text-[#79C0FF]",
        high: "bg-[#1B1228] text-[#BC8CFF]",
        urgent: "bg-[#241313] text-[#FF7B72]"
    };

    const severityStyles = {
        low: "bg-[#191D22] text-[#8B949E]",
        medium: "bg-[#0D1B2B] text-[#79C0FF]",
        high: "bg-[#1B1228] text-[#BC8CFF]",
        critical: "bg-[#241313] text-[#FF7B72]"
    };

    const status = bug.status || "open";
    const priority = bug.priority || "medium";
    const severity = bug.severity || "medium";

    const capitalize = (value) =>
        value.charAt(0).toUpperCase() + value.slice(1);

    const badgeClass =
        "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-medium capitalize";

    const handleNavigate = () => {
        navigate(`/bugs/${bug._id}`);
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleNavigate();
        }
    };

    const formatDate = (date) => {
        if (!date) return "";

        return new Date(date).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    return (
        <article
            role="button"
            tabIndex={0}
            aria-label={`Open bug: ${bug.title}`}
            onClick={handleNavigate}
            onKeyDown={handleKeyDown}
            className="group min-w-0 w-full cursor-pointer rounded-lg border border-[#262626] bg-[#0D0D0D] p-3 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-[#505050] hover:bg-[#111111] hover:shadow-[0_6px_18px_rgba(0,0,0,0.25)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#606060] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D0D0D]"
        >
            <div className="flex min-w-0 flex-col gap-1">
                <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="shrink-0 text-xs font-semibold tracking-wide text-[#D4D4D4]">
                            BUG-{String(bug._id).slice(-6).toUpperCase()}
                        </span>

                        {isDuplicate && (
                            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#A78BFA]">
                                <LuGitBranch className="h-3.5 w-3.5" />
                                Duplicate
                            </span>
                        )}

                        {bug.dueDate && (
                            <span className="inline-flex shrink-0 items-center gap-1 text-xs text-[#8B949E]">
                                <LuClock className="h-3.5 w-3.5" />
                                {formatDate(bug.dueDate)}
                            </span>
                        )}
                    </div>

                    <span
                        className={`${badgeClass} ${
                            statusStyles[status] || "bg-[#191D22] text-[#8B949E]"
                        }`}
                    >
                        {status.replace("-", " ")}
                    </span>
                </div>

                <h3 className="min-w-0 break-words text-sm font-semibold leading-5 tracking-tight text-[#D4D4D4] transition-colors duration-200 group-hover:text-[#E5E5E5] [overflow-wrap:anywhere]">
                    {bug.title}
                </h3>

                <div className="flex min-w-0 items-end gap-2">
                    <p className="min-w-0 flex-1 break-words text-xs leading-4 text-[#8B949E] [overflow-wrap:anywhere]">
                        {bug.description || "No description provided."}
                    </p>

                    <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
                        <span
                            className={`${badgeClass} ${
                                priorityStyles[priority] || "bg-[#191D22] text-[#8B949E]"
                            }`}
                        >
                            {capitalize(priority)} Priority
                        </span>

                        <span
                            className={`${badgeClass} ${
                                severityStyles[severity] || "bg-[#191D22] text-[#8B949E]"
                            }`}
                        >
                            {capitalize(severity)} Severity
                        </span>
                    </div>
                </div>
            </div>
        </article>
    );
}

export default BrowseBugCard;
