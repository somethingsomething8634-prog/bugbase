import { useCallback, useEffect, useState } from "react";
import { LuCircleAlert } from "react-icons/lu";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import socket from "../socket";

import BrowseBugsHeader from "../components/browseBugs/BrowseBugsHeader";
import BrowseBugsFilters from "../components/browseBugs/BrowseBugsFilters";
import BrowseBugsList from "../components/browseBugs/BrowseBugsList";

const BUGS_PER_PAGE = 10;

function BrowseBugs() {
    const { projectId } = useParams();
    const navigate = useNavigate();

    const [project, setProject] = useState(null);
    const [bugs, setBugs] = useState([]);
    const [allProjectBugs, setAllProjectBugs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [appliedSearch, setAppliedSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [priorityFilter, setPriorityFilter] = useState("");
    const [severityFilter, setSeverityFilter] = useState("");
    const [duplicateType, setDuplicateType] = useState("all");
    const [sortOrder, setSortOrder] = useState("newest");

    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [totalBugs, setTotalBugs] = useState(0);

    useEffect(() => {
        if (!projectId) return;

        const joinProjectRoom = () => {
            socket.emit("join-project", projectId, (response) => {
                if (response?.success) {
                    console.log("Joined project room:", response.room);
                } else {
                    console.error(
                        "Failed to join project room:",
                        response?.message
                    );
                }
            });
        };

        if (socket.connected) {
            joinProjectRoom();
        } else {
            socket.once("connect", joinProjectRoom);
        }

        return () => {
            socket.off("connect", joinProjectRoom);
        };
    }, [projectId]);

    const fetchProject = useCallback(async () => {
        try {
            const res = await api.get(`/projects/${projectId}`);
            setProject(res.data.project || res.data);
        } catch (err) {
            console.error("Fetch project error:", err);

            if (err.response?.status === 401) {
                navigate("/login", { replace: true });
                return;
            }

            setError(
                err.response?.data?.message ||
                "Failed to load project details."
            );
        }
    }, [projectId, navigate]);

    const fetchAllProjectBugs = useCallback(async () => {
        try {
            const params = new URLSearchParams({
                project: projectId
            });

            const res = await api.get(`/bugs?${params.toString()}`);

            setAllProjectBugs(
                Array.isArray(res.data) ? res.data : []
            );
        } catch (err) {
            console.error("Fetch all project bugs error:", err);

            if (err.response?.status === 401) {
                navigate("/login", { replace: true });
            }
        }
    }, [projectId, navigate]);

    const fetchBugs = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const params = new URLSearchParams({
                project: projectId,
                sort: sortOrder,
                page: String(currentPage),
                limit: String(BUGS_PER_PAGE)
            });

            if (appliedSearch) {
                params.append("search", appliedSearch);
            }

            if (statusFilter) {
                params.append("status", statusFilter);
            }

            if (priorityFilter) {
                params.append("priority", priorityFilter);
            }

            if (severityFilter) {
                params.append("severity", severityFilter);
            }

            if (duplicateType !== "all") {
                params.append("duplicateType", duplicateType);
            }

            const res = await api.get(`/bugs?${params.toString()}`);

            setBugs(
                Array.isArray(res.data?.bugs) ? res.data.bugs : []
            );

            setCurrentPage(res.data?.currentPage || 1);
            setTotalPages(res.data?.totalPages || 0);
            setTotalBugs(res.data?.totalBugs || 0);
        } catch (err) {
            console.error("Fetch bugs error:", err);

            if (err.response?.status === 401) {
                navigate("/login", { replace: true });
                return;
            }

            setError(
                err.response?.data?.message ||
                "Failed to load project bugs."
            );
        } finally {
            setLoading(false);
        }
    }, [
        projectId,
        appliedSearch,
        statusFilter,
        priorityFilter,
        severityFilter,
        duplicateType,
        sortOrder,
        currentPage,
        navigate
    ]);

    useEffect(() => {
        if (projectId) {
            fetchProject();
            fetchAllProjectBugs();
        }
    }, [projectId, fetchProject, fetchAllProjectBugs]);

    useEffect(() => {
        if (projectId) {
            fetchBugs();
        }
    }, [projectId, fetchBugs]);

    const handleSearch = (e) => {
        e.preventDefault();
        setCurrentPage(1);
        setAppliedSearch(search.trim());
    };

    const handleClearAll = () => {
        setSearch("");
        setAppliedSearch("");
        setStatusFilter("");
        setPriorityFilter("");
        setSeverityFilter("");
        setDuplicateType("all");
        setSortOrder("newest");
        setCurrentPage(1);
    };

    const getDuplicateMasterId = (bug) => {
        if (!bug?.duplicateOf) return null;

        if (typeof bug.duplicateOf === "object") {
            return bug.duplicateOf._id || bug.duplicateOf.id || null;
        }

        return bug.duplicateOf;
    };

    const getLinkedDuplicateCount = (masterBug) => {
        return allProjectBugs.filter((bug) => {
            const masterId = getDuplicateMasterId(bug);

            return (
                Boolean(bug.isDuplicate || masterId) &&
                String(masterId) === String(masterBug._id)
            );
        }).length;
    };

    if (!project && loading) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-[#0B0B0B] text-[#A3A3A3]">
                <div className="flex flex-col items-center gap-4">
                    <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#262626] border-t-[#F5F5F5]" />
                    <p className="text-sm">
                        Loading Browse Bugs...
                    </p>
                </div>
            </main>
        );
    }

    if (!project && error) {
        return (
            <main className="flex min-h-screen flex-col items-center justify-center bg-[#050505] px-6 text-[#F5F5F5]">
                <div className="flex h-16 w-16 items-center justify-center rounded-xl border border-[#262626] bg-[#171717]">
                    <LuCircleAlert className="h-8 w-8 text-[#A3A3A3]" />
                </div>

                <h2 className="mt-5 text-xl font-semibold text-[#F5F5F5]">
                    Unable to load project
                </h2>

                <p className="mt-2 max-w-md text-center text-sm leading-6 text-[#888888]">
                    We couldn't retrieve this project's details. It may have
                    been removed or a temporary issue occurred.
                </p>

                <div className="mt-6 flex items-center gap-3">
                    <button
                        type="button"
                        onClick={() => navigate("/projects")}
                        className="rounded-md border border-[#303030] bg-[#171717] px-4 py-2.5 text-sm font-medium text-[#E5E5E5] transition hover:bg-[#222222]"
                    >
                        Back to Projects
                    </button>

                    <button
                        type="button"
                        onClick={fetchProject}
                        className="rounded-md bg-[#E5E5E5] px-4 py-2.5 text-sm font-medium text-[#050505] transition hover:bg-[#D4D4D4]"
                    >
                        Try Again
                    </button>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen min-w-0 overflow-x-hidden bg-[#0B0B0B] text-[#D4D4D4]">
            <section className="mx-auto w-full max-w-7xl space-y-6 px-4 py-7 sm:px-6 sm:py-8 lg:px-8">
                <BrowseBugsHeader
                    project={project}
                    projectId={projectId}
                />

                <BrowseBugsFilters
                    search={search}
                    setSearch={setSearch}
                    onSearch={handleSearch}
                    statusFilter={statusFilter}
                    setStatusFilter={(value) => {
                        setStatusFilter(value);
                        setCurrentPage(1);
                    }}
                    priorityFilter={priorityFilter}
                    setPriorityFilter={(value) => {
                        setPriorityFilter(value);
                        setCurrentPage(1);
                    }}
                    severityFilter={severityFilter}
                    setSeverityFilter={(value) => {
                        setSeverityFilter(value);
                        setCurrentPage(1);
                    }}
                    duplicateType={duplicateType}
                    setDuplicateType={(value) => {
                        setDuplicateType(value);
                        setCurrentPage(1);
                    }}
                    sortOrder={sortOrder}
                    setSortOrder={(value) => {
                        setSortOrder(value);
                        setCurrentPage(1);
                    }}
                    onClearAll={handleClearAll}
                />

                <BrowseBugsList
                    bugs={bugs}
                    loading={loading}
                    projectId={projectId}
                    handleClearAll={handleClearAll}
                    getLinkedDuplicateCount={getLinkedDuplicateCount}
                    currentPage={currentPage}
                    totalPages={totalPages}
                    totalBugs={totalBugs}
                    onPageChange={setCurrentPage}
                />
            </section>
        </main>
    );
}

export default BrowseBugs;