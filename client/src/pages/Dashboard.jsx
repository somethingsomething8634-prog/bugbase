import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { LuChevronDown, LuCheck } from "react-icons/lu";
import api from "../api/axios";

import DashboardHeader from "../components/dashboard/DashboardHeader";
import DashboardMetrics from "../components/dashboard/DashboardMetrics";
import DashboardAnalytics from "../components/dashboard/DashboardAnalytics";
import YourProjects from "../components/dashboard/YourProjects";
import RecentBugs from "../components/dashboard/RecentBugs";

function getStoredUser() {
    try {
        const storedUser = localStorage.getItem("user");
        return storedUser ? JSON.parse(storedUser) : null;
    } catch {
        return null;
    }
}

function ProjectDropdown({
    projects,
    selectedProjectId,
    onSelect,
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [highlightedIndex, setHighlightedIndex] = useState(0);
    const dropdownRef = useRef(null);

    const selectedProject = projects.find(
        (project) => project._id === selectedProjectId
    );

    const selectedIndex = projects.findIndex(
        (project) => project._id === selectedProjectId
    );

    useEffect(() => {
        if (!isOpen) return;

        const handleOutsideClick = (event) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target)
            ) {
                setIsOpen(false);
            }
        };

        const handleEscape = (event) => {
            if (event.key === "Escape") {
                setIsOpen(false);
            }
        };

        document.addEventListener("mousedown", handleOutsideClick);
        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
            document.removeEventListener("keydown", handleEscape);
        };
    }, [isOpen]);

    const openDropdown = () => {
        setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : 0);
        setIsOpen(true);
    };

    const handleTriggerKeyDown = (event) => {
        if (event.key === "ArrowDown") {
            event.preventDefault();

            if (!isOpen) {
                openDropdown();
            } else {
                setHighlightedIndex((current) =>
                    Math.min(current + 1, projects.length - 1)
                );
            }
        }

        if (event.key === "ArrowUp") {
            event.preventDefault();

            if (!isOpen) {
                openDropdown();
            } else {
                setHighlightedIndex((current) =>
                    Math.max(current - 1, 0)
                );
            }
        }

        if (event.key === "Enter" && isOpen) {
            event.preventDefault();

            const project = projects[highlightedIndex];

            if (project) {
                onSelect(project._id);
                setIsOpen(false);
            }
        }

        if (event.key === " " && !isOpen) {
            event.preventDefault();
            openDropdown();
        }
    };

    const handleSelect = (projectId) => {
        onSelect(projectId);
        setIsOpen(false);
    };

    return (
        <div
            ref={dropdownRef}
            className="relative w-full sm:w-auto sm:min-w-[220px]"
        >
            <button
                type="button"
                onClick={() => {
                    if (isOpen) {
                        setIsOpen(false);
                    } else {
                        openDropdown();
                    }
                }}
                onKeyDown={handleTriggerKeyDown}
                aria-label="Select project for analytics"
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                className={`flex w-full items-center justify-between gap-3 rounded-md border bg-[#101010] px-3 py-2.5 text-sm text-[#D4D4D4] outline-none transition-all duration-200 hover:bg-[#151515] focus-visible:ring-2 focus-visible:ring-[#404040] ${isOpen
                        ? "border-[#505050]"
                        : "border-[#262626] hover:border-[#404040]"
                    }`}
            >
                <span className="min-w-0 truncate text-left">
                    {selectedProject?.name || "Select project"}
                </span>

                <LuChevronDown
                    className={`h-4 w-4 shrink-0 text-[#737373] transition-transform duration-200 ${isOpen ? "rotate-180" : ""
                        }`}
                />
            </button>

            {isOpen && (
                <div
                    role="listbox"
                    aria-label="Projects"
                    className="absolute right-0 top-full z-50 mt-2 max-h-60 w-full overflow-y-auto rounded-lg border border-[#303030] bg-[#111111] p-1.5 shadow-[0_12px_35px_rgba(0,0,0,0.55)]"
                >
                    {projects.map((project, index) => {
                        const isSelected =
                            project._id === selectedProjectId;

                        const isHighlighted =
                            index === highlightedIndex;

                        return (
                            <button
                                key={project._id}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                onMouseEnter={() =>
                                    setHighlightedIndex(index)
                                }
                                onClick={() =>
                                    handleSelect(project._id)
                                }
                                className={`flex w-full items-center justify-between gap-3 rounded-md px-3 py-2.5 text-left text-sm transition-colors ${isHighlighted
                                        ? "bg-[#1C1C1C]"
                                        : "hover:bg-[#1A1A1A]"
                                    } ${isSelected
                                        ? "text-[#F5F5F5]"
                                        : "text-[#A3A3A3]"
                                    }`}
                            >
                                <span className="min-w-0 truncate">
                                    {project.name}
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

function Dashboard() {
    const navigate = useNavigate();

    const [user, setUser] = useState(null);
    const [projects, setProjects] = useState([]);
    const [bugs, setBugs] = useState([]);
    const [selectedProjectId, setSelectedProjectId] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let isMounted = true;

        const fetchDashboardData = async () => {
            try {
                setLoading(true);
                setError("");

                const [userResult, projectsRes, bugsRes] = await Promise.all([
                    api.get("/auth/me").catch((err) => {
                        if (err.response?.status === 401) throw err;
                        return { data: { user: getStoredUser() } };
                    }),
                    api.get("/projects"),
                    api.get("/bugs"),
                ]);

                if (!isMounted) return;

                const fetchedProjects = Array.isArray(projectsRes.data)
                    ? projectsRes.data
                    : [];

                const fetchedBugs = Array.isArray(bugsRes.data)
                    ? bugsRes.data
                    : [];

                setUser(
                    userResult.data?.user ||
                    userResult.data ||
                    getStoredUser()
                );

                setProjects(fetchedProjects);
                setBugs(fetchedBugs);

                setSelectedProjectId((currentId) =>
                    fetchedProjects.some(
                        (project) => project._id === currentId
                    )
                        ? currentId
                        : fetchedProjects[0]?._id || ""
                );
            } catch (err) {
                console.error("Dashboard load error:", err);

                if (!isMounted) return;

                if (err.response?.status === 401) {
                    navigate("/login", { replace: true });
                    return;
                }

                setError(
                    err.response?.data?.message ||
                    "Failed to load dashboard workspace."
                );
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        fetchDashboardData();

        return () => {
            isMounted = false;
        };
    }, [navigate]);

    const uniqueBugs = bugs.filter(
        (bug) => bug.isDuplicate !== true && !bug.duplicateOf
    );

    const totalBugs = bugs.length;
    const originalBugsCount = uniqueBugs.length;
    const duplicateBugsCount = totalBugs - originalBugsCount;

    const unresolvedBugs = uniqueBugs.filter(
        (bug) => ["open", "investigating"].includes(bug.status)
    ).length;

    const underwayBugs = uniqueBugs.filter(
        (bug) => bug.status === "in-progress"
    ).length;

    const completedBugs = uniqueBugs.filter(
        (bug) => ["fixed", "verifying", "resolved"].includes(bug.status)
    ).length;

    const criticalBugs = uniqueBugs.filter(
        (bug) => bug.severity === "critical"
    ).length;

    const metrics = [
        {
            label: "Total Bugs",
            value: totalBugs,
            description: "Across all your projects",
            breakdown: [
                {
                    label: "Original",
                    value: originalBugsCount,
                    type: "original",
                },
                {
                    label: "Duplicates",
                    value: duplicateBugsCount,
                    type: "duplicate",
                },
            ],
        },
        {
            label: "Unresolved",
            value: unresolvedBugs,
            description: "Original bugs that are open or investigating",
        },
        {
            label: "Underway",
            value: underwayBugs,
            description: "Original bugs currently in progress",
        },
        {
            label: "Completed",
            value: completedBugs,
            description:
                "Original bugs that are fixed, verifying or resolved",
        },
        {
            label: "Critical",
            value: criticalBugs,
            description: "Original bugs with critical severity",
        },
    ];

    const recentBugs = [...bugs]
        .sort(
            (a, b) =>
                new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
        )
        .slice(0, 4);

    if (loading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#262626] border-t-[#F5F5F5]" />

                    <p className="text-sm text-[#8A8A8A]">
                        Loading dashboard...
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full space-y-7">
            <DashboardHeader />

            {error && (
                <div
                    role="alert"
                    className="rounded-lg border border-[#303030] bg-[#0B0B0B] px-4 py-3 text-sm text-[#D4D4D4]"
                >
                    <p className="font-medium text-[#F5F5F5]">
                        Unable to load dashboard
                    </p>

                    <p className="mt-1 text-[#8A8A8A]">{error}</p>
                </div>
            )}

            <section aria-label="Bug overview">
                <DashboardMetrics metrics={metrics} />
            </section>

            {projects.length > 0 && (
                <section className="overflow-hidden rounded-lg border border-[#262626] bg-[#0B0B0B]">
                    <div className="flex flex-col gap-4 border-b border-[#262626] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                        <div className="space-y-1">
                            <h2 className="text-base font-semibold tracking-tight text-[#F5F5F5]">
                                Project Analytics
                            </h2>

                            <p className="text-sm text-[#8A8A8A]">
                                Inspect project health and developer workload.
                            </p>
                        </div>

                        <div className="w-full sm:w-auto">
                            <ProjectDropdown
                                projects={projects}
                                selectedProjectId={selectedProjectId}
                                onSelect={setSelectedProjectId}
                            />
                        </div>
                    </div>

                    <div className="p-4 sm:p-6">
                        {selectedProjectId ? (
                            <DashboardAnalytics
                                projectId={selectedProjectId}
                            />
                        ) : (
                            <div className="flex min-h-[160px] items-center justify-center text-sm text-[#707070]">
                                Select a project to view analytics.
                            </div>
                        )}
                    </div>
                </section>
            )}

            <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                <YourProjects projects={projects} />
                <RecentBugs bugs={recentBugs} />
            </section>
        </div>
    );
}

export default Dashboard;