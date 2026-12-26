import { useEffect, useState } from "react";
import api from "../../api/axios";
import { FiClock, FiUsers } from "react-icons/fi";
import {
    LuBug,
    LuClipboard,
    LuGitBranch,
    LuRadar,
    LuSearch,
    LuCheck,
    LuClipboardCheck,
    LuCheckCheck,
    LuUserRoundSearch,
} from "react-icons/lu";

const STATUS_LABELS = {
    open: "Open",
    investigating: "Investigating",
    "in-progress": "In Progress",
    fixed: "Fixed",
    verifying: "Verifying",
    resolved: "Resolved",
};

const MONTH_LABELS = {
    created: "Bugs Created Over Time",
    resolved: "Bugs Resolved Over Time",
};

const metricIcons = {
    "Unique Bugs": LuBug,
    "Total Reports": LuClipboard,
    "Duplicate Reports": LuGitBranch,
    "Open / Investigating": LuRadar,
    "In Progress": LuSearch,
    Fixed: LuCheck,
    Verifying: LuClipboardCheck,
    Resolved: LuCheckCheck,
};

const DashboardAnalytics = ({ projectId }) => {
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let isMounted = true;

        const fetchAnalytics = async () => {
            if (!projectId) {
                setAnalytics(null);
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                setError("");
                setAnalytics(null);

                const res = await api.get(
                    `/projects/${projectId}/analytics`
                );

                if (isMounted) {
                    setAnalytics(res.data || null);
                }
            } catch (err) {
                console.error("Error fetching analytics:", err);

                if (isMounted) {
                    setError(
                        err.response?.data?.message ||
                        "Failed to load project analytics."
                    );
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        fetchAnalytics();

        return () => {
            isMounted = false;
        };
    }, [projectId]);

    if (loading) {
        return (
            <div className="rounded-lg border border-[#262626] bg-[#0B0B0B] p-6 text-center text-sm text-[#8A8A8A]">
                <p className="animate-pulse">
                    Loading project analytics...
                </p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="rounded-lg border border-[#262626] bg-[#0B0B0B] p-4 text-sm text-[#D4D4D4]">
                {error}
            </div>
        );
    }

    if (!analytics) {
        return (
            <div className="rounded-lg border border-[#262626] bg-[#0B0B0B] p-6 text-center text-sm text-[#707070]">
                No analytics data available.
            </div>
        );
    }

    const uniqueBugs = analytics.uniqueBugs ?? analytics.totalBugs ?? 0;
    const totalReports = analytics.totalReports ?? uniqueBugs;
    const duplicateReports = analytics.duplicateReports ?? 0;

    const statusCounts = analytics.statusCounts || {};
    const severityCounts = analytics.severityCounts || {};
    const developerWorkload = analytics.developerWorkload || {};

    const openCount =
        (statusCounts.open || 0) +
        (statusCounts.investigating || 0);

    const inProgressCount = statusCounts["in-progress"] || 0;
    const fixedCount = statusCounts.fixed || 0;
    const verifyingCount = statusCounts.verifying || 0;
    const resolvedCount = statusCounts.resolved || 0;

    const averageResolutionTime =
        Number(analytics.averageResolutionTimeHours) || 0;

    const createdOverTime = analytics.createdOverTime || [];
    const resolvedOverTime = analytics.resolvedOverTime || [];

    const metrics = [
        {
            label: "Unique Bugs",
            value: uniqueBugs,
            description: "Original bugs only",
        },
        {
            label: "Total Reports",
            value: totalReports,
            description: "Original + duplicate reports",
        },
        {
            label: "Duplicate Reports",
            value: duplicateReports,
            description: "Reports linked to original bugs",
        },
        { label: "Open / Investigating", value: openCount },
        { label: "In Progress", value: inProgressCount },
        { label: "Fixed", value: fixedCount },
        { label: "Verifying", value: verifyingCount },
        { label: "Resolved", value: resolvedCount },
    ];

    const renderMonthlyChart = (data, title) => {
        const maxCount = Math.max(
            1,
            ...data.map((item) => item.count || 0)
        );

        return (
            <div className="rounded-lg border border-[#262626] bg-[#0B0B0B] p-5">
                <div className="mb-5">
                    <h3 className="text-sm font-medium text-[#E5E5E5]">
                        {title}
                    </h3>
                </div>

                {data.length === 0 ? (
                    <p className="rounded-md border border-[#262626] bg-[#101010] p-4 text-sm text-[#707070]">
                        No monthly data available yet.
                    </p>
                ) : (
                    <div className="space-y-4">
                        {data.map((item) => {
                            const count = item.count || 0;
                            const width = (count / maxCount) * 100;

                            return (
                                <div key={item.month}>
                                    <div className="mb-2 flex items-center justify-between gap-3">
                                        <span className="text-xs text-[#8A8A8A]">
                                            {item.month}
                                        </span>

                                        <span className="text-xs font-medium tabular-nums text-[#D4D4D4]">
                                            {count}
                                        </span>
                                    </div>

                                    <div className="h-1.5 overflow-hidden rounded-full bg-[#222222]">
                                        <div
                                            className="h-full rounded-full bg-[#D4D4D4] transition-all duration-500"
                                            style={{ width: `${width}%` }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="space-y-5 pt-1">
            <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {metrics.map((metric) => {
                    const Icon = metricIcons[metric.label];

                    return (
                        <div
                            key={metric.label}
                            className="group rounded-lg border border-[#262626] bg-[#0B0B0B] p-4 transition-colors hover:border-[#404040] hover:bg-[#0D0D0D]"
                        >
                            <div className="flex items-center justify-between gap-3">
                                <p className="text-xs font-medium text-[#8A8A8A]">
                                    {metric.label}
                                </p>

                                {Icon && (
                                    <Icon className="h-4 w-4 shrink-0 text-[#707070] transition-colors group-hover:text-[#A3A3A3]" />
                                )}
                            </div>

                            <p className="mt-3 text-2xl font-semibold tracking-tight text-[#F5F5F5]">
                                {metric.value}
                            </p>

                            {metric.description && (
                                <p className="mt-1 text-xs text-[#707070]">
                                    {metric.description}
                                </p>
                            )}
                        </div>
                    );
                })}
            </section>

            <section className="flex flex-col gap-4 rounded-lg border border-[#262626] bg-[#0B0B0B] p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <div className="flex items-center gap-2">
                        <FiClock className="h-4 w-4 text-[#707070]" />
                        <h3 className="text-sm font-medium text-[#A3A3A3]">
                            Average Resolution Time
                        </h3>
                    </div>

                    <p className="mt-3 text-3xl font-semibold tracking-tight text-[#F5F5F5]">
                        {averageResolutionTime.toLocaleString()}{" "}
                        <span className="text-base font-medium text-[#8A8A8A]">
                            hours
                        </span>
                    </p>
                </div>

                <p className="max-w-sm text-xs leading-relaxed text-[#707070]">
                    Calculated from original bug creation to complete resolution.
                </p>
            </section>

            <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {renderMonthlyChart(
                    createdOverTime,
                    MONTH_LABELS.created
                )}

                {renderMonthlyChart(
                    resolvedOverTime,
                    MONTH_LABELS.resolved
                )}
            </section>

            <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="rounded-lg border border-[#262626] bg-[#0B0B0B] p-5">
                    <div className="mb-4">
                        <h3 className="text-sm font-medium text-[#E5E5E5]">
                            Status Breakdown
                        </h3>
                    </div>

                    <div className="space-y-2">
                        {Object.entries(STATUS_LABELS).map(([status, label]) => (
                            <div
                                key={status}
                                className="flex items-center justify-between gap-3 border-b border-[#1F1F1F] py-3 last:border-0"
                            >
                                <span className="text-sm text-[#A3A3A3]">
                                    {label}
                                </span>

                                <span className="text-sm font-medium tabular-nums text-[#E5E5E5]">
                                    {statusCounts[status] || 0}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="rounded-lg border border-[#262626] bg-[#0B0B0B] p-5">
                    <div className="mb-4">
                        <h3 className="text-sm font-medium text-[#E5E5E5]">
                            Severity Breakdown
                        </h3>
                    </div>

                    <div className="space-y-2">
                        {["low", "medium", "high", "critical"].map((severity) => {
                            const count = severityCounts[severity] || 0;

                            return (
                                <div
                                    key={severity}
                                    className="flex items-center justify-between gap-3 border-b border-[#1F1F1F] py-3 last:border-0"
                                >
                                    <span className="text-sm capitalize text-[#A3A3A3]">
                                        {severity}
                                    </span>

                                    <span className="text-sm font-medium tabular-nums text-[#E5E5E5]">
                                        {count} {count === 1 ? "bug" : "bugs"}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            <section className="rounded-lg border border-[#262626] bg-[#0B0B0B] p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                    <h3 className="text-sm font-medium text-[#E5E5E5]">
                        Developer Workload
                    </h3>
                    <FiUsers className="h-4 w-4 text-[#707070]" />
                </div>

                <p className="mb-4 text-xs text-[#707070]">
                    Assigned bugs across project developers.
                </p>

                {Object.keys(developerWorkload).length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-md border border-[#262626] bg-[#101010] px-4 py-8 text-center">
                        <LuUserRoundSearch className="mb-3 h-8 w-8 text-[#525252]" />

                        <p className="text-sm text-[#8A8A8A]">
                            No bugs assigned to developers in this project yet.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {Object.entries(developerWorkload).map(([developer, count]) => (
                            <div
                                key={developer}
                                className="flex items-center justify-between gap-3 rounded-md border border-[#262626] bg-[#101010] p-3.5 transition-colors hover:border-[#363636]"
                            >
                                <span className="truncate text-sm font-medium text-[#D4D4D4]">
                                    {developer}
                                </span>

                                <span className="shrink-0 text-xs font-medium tabular-nums text-[#A3A3A3]">
                                    {count} {count === 1 ? "bug" : "bugs"}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
};

export default DashboardAnalytics;