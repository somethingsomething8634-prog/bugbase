import {
    LuBug,
    LuSearch,
    LuWorkflow,
    LuGitBranch,
    LuClipboardCheck,
    LuSkull,
} from "react-icons/lu";

const metricIcons = {
    "Total Bugs": LuBug,
    Unresolved: LuSearch,
    Underway: LuWorkflow,
    Completed: LuClipboardCheck,
    Critical: LuSkull,
};

function DashboardMetrics({ metrics }) {
    return (
        <section>
            <div className="mb-4">
                <h2 className="text-lg font-semibold tracking-tight text-[#F5F5F5]">
                    Workspace Overview
                </h2>

                <p className="mt-1 text-sm text-[#8A8A8A]">
                    Bug statistics across all your joined projects.
                </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                {metrics.map((metric) => {
                    const Icon = metricIcons[metric.label];

                    return (
                        <div
                            key={metric.label}
                            className="group rounded-lg border border-[#262626] bg-[#0B0B0B] p-3.5 transition-colors duration-200 hover:border-[#404040] hover:bg-[#0D0D0D]"
                        >
                            <div className="flex items-center justify-between">
                                <p className="text-sm font-medium text-[#A3A3A3]">
                                    {metric.label}
                                </p>

                                {Icon && (
                                    <Icon className="h-5 w-5 text-[#737373]" />
                                )}
                            </div>

                            <p className="mt-3 text-2xl font-semibold tracking-tight text-[#F5F5F5]">
                                {metric.value}
                            </p>

                            {metric.breakdown && (
                                <div className="mt-2.5 flex flex-wrap gap-1.5">
                                    {metric.breakdown.map((item) => (
                                        <span
                                            key={item.label}
                                            className="rounded border border-[#303030] bg-[#141414] px-2 py-1 text-[11px] font-medium text-[#A3A3A3]"
                                        >
                                            {item.value} {item.label}
                                        </span>
                                    ))}
                                </div>
                            )}

                            <p className="mt-2 text-xs leading-relaxed text-[#707070]">
                                {metric.description}
                            </p>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}

export default DashboardMetrics;