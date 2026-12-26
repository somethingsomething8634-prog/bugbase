import {
    LuUsers,
    LuSearchCheck,
    LuUserX,
} from "react-icons/lu";

function BugCollaboration({
    onlineViewers = [],
    bug,
    canInvestigate,
    isInvestigating,
    onToggleInvestigation,
}) {
    const investigators = bug.investigators || [];

    return (
        <div className="grid grid-cols-2 gap-3">
            <section className="flex min-w-0 flex-col rounded-lg border border-[#262626] bg-[#0B0B0B] p-3.5">
                <div className="flex min-w-0 items-center justify-between gap-2">
                    <h2 className="truncate text-sm font-semibold text-[#F5F5F5]">
                        Currently Viewing
                    </h2>

                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#102019] px-2 py-1 text-[10px] font-medium text-[#56D364]">
                        <LuUsers className="h-3 w-3" />
                        {onlineViewers.length} online
                    </span>
                </div>

                <div className="custom-scrollbar mt-3 h-36 space-y-2 overflow-y-auto pr-1">
                    {onlineViewers.map((viewer) => (
                        <div
                            key={viewer.userId}
                            title={viewer.email || viewer.name}
                            className="flex min-w-0 items-center gap-2.5 rounded-md px-1.5 py-1.5 transition-colors hover:bg-[#141414]"
                        >
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#262626] bg-[#171717] text-[10px] font-semibold uppercase text-[#D4D4D4]">
                                {(viewer.name || viewer.email || "?").charAt(0)}
                            </span>

                            <span className="min-w-0 flex-1 truncate text-xs font-medium text-[#D4D4D4]">
                                {viewer.name || viewer.email || "Teammate"}
                            </span>

                            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                        </div>
                    ))}
                </div>
            </section>

            <section className="flex min-w-0 flex-col rounded-lg border border-[#262626] bg-[#0B0B0B] p-3.5">
                <div className="flex min-w-0 items-center justify-between gap-2">
                    <h2 className="truncate text-sm font-semibold text-[#F5F5F5]">
                        Active Investigators
                    </h2>

                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#102019] px-2 py-1 text-[10px] font-medium text-[#56D364]">
                        <LuSearchCheck className="h-3 w-3" />
                        {investigators.length} active
                    </span>
                </div>

                <div className="custom-scrollbar mt-3 h-36 space-y-2 overflow-y-auto pr-1">
                    {investigators.length > 0 ? (
                        investigators.map((investigator) => (
                            <div
                                key={investigator._id || investigator}
                                className="flex min-w-0 items-center gap-2.5 rounded-md px-1.5 py-1.5 transition-colors hover:bg-[#141414]"
                            >
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#262626] bg-[#171717] text-[10px] font-semibold uppercase text-[#D4D4D4]">
                                    {(investigator.name || investigator.email || "?").charAt(0)}
                                </span>

                                <span className="min-w-0 flex-1 truncate text-xs font-medium text-[#D4D4D4]">
                                    {investigator.name ||
                                        investigator.email ||
                                        "Teammate"}
                                </span>
                            </div>
                        ))
                    ) : (
                        <div className="flex h-full flex-col items-center justify-center gap-2 px-2 text-center">
                            <LuUserX className="h-5 w-5 text-[#525252]" />

                            <span className="text-xs text-[#707070]">
                                No one is currently investigating
                            </span>
                        </div>
                    )}
                </div>

                {(canInvestigate || isInvestigating) && (
                    <button
                        type="button"
                        onClick={onToggleInvestigation}
                        className={`mt-3 inline-flex w-full shrink-0 items-center justify-center rounded-md border px-3 py-2 text-xs font-medium transition-colors ${isInvestigating
                                ? "border-[#303030] bg-[#141414] text-[#D4D4D4] hover:border-[#454545] hover:bg-[#1D1D1D]"
                                : "border-[#404040] bg-[#E5E5E5] text-[#111111] hover:border-white hover:bg-white"
                            }`}
                    >
                        {isInvestigating
                            ? "Stop Investigation"
                            : "Start Investigation"}
                    </button>
                )}
            </section>
        </div>
    );
}

export default BugCollaboration;