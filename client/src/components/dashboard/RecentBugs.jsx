import { Link } from "react-router-dom";
import { LuBugOff } from "react-icons/lu";

function RecentBugs({ bugs }) {
    const statusStyles = {
        open: "bg-[#241313] text-[#FF7B72]",
        investigating: "bg-[#0D1B2B] text-[#79C0FF]",
        "in-progress": "bg-[#0A2020] text-[#56D6C9]",
        fixed: "bg-[#102116] text-[#3FB950]",
        verifying: "bg-[#1B1228] text-[#BC8CFF]",
        resolved: "bg-[#102019] text-[#56D364]",
    };

    const badgeClass =
        "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-medium capitalize";

    return (
        <div className="rounded-lg border border-[#262626] bg-[#0B0B0B] p-4">
            <div className="mb-4">
                <h2 className="text-base font-semibold tracking-tight text-[#F5F5F5]">
                    Recent Bugs
                </h2>

                <p className="mt-1 text-sm text-[#8A8A8A]">
                    Latest created bugs across your projects.
                </p>
            </div>

            {bugs.length === 0 ? (
                <div className="flex min-h-[100px] flex-col items-center justify-center rounded-md border border-[#262626] bg-[#101010] px-4 py-6 text-center">
                    <LuBugOff className="mb-2.5 h-5 w-5 text-[#707070]" />

                    <p className="text-sm font-medium text-[#8A8A8A]">
                        No bugs recorded yet.
                    </p>
                </div>
            ) : (
                <div className="space-y-2">
                    {bugs.map((bug) => {
                        const status = bug.status || "open";

                        return (
                            <Link
                                key={bug._id}
                                to={`/bugs/${bug._id}`}
                                className="group block rounded-md border border-[#262626] bg-[#101010] p-3 transition-all duration-200 hover:-translate-y-1 hover:border-[#404040] hover:bg-[#151515] hover:shadow-lg hover:shadow-black/20"
                            >
                                <div className="flex items-center justify-between gap-3">
                                    <div className="min-w-0 flex-1">
                                        <div className="mb-2 flex flex-wrap items-center gap-2">
                                            <span className="truncate text-xs text-[#707070]">
                                                {bug.project?.name || "Project"}
                                            </span>
                                        </div>

                                        <p className="line-clamp-1 text-sm font-medium text-[#E5E5E5] transition-colors group-hover:text-white">
                                            {bug.title}
                                        </p>
                                    </div>

                                    <span
                                        className={`${badgeClass} ${statusStyles[status] ||
                                            "bg-[#191D22] text-[#8B949E]"
                                            }`}
                                    >
                                        {status.replace("-", " ")}
                                    </span>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export default RecentBugs;
