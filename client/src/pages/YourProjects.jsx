import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiGrid } from "react-icons/fi";
import { toast } from "react-toastify";

import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

import ProjectCreateForm from "../components/yourProjects/ProjectCreateForm";
import ProjectList from "../components/yourProjects/ProjectList";

function YourProjects() {
    const navigate = useNavigate();
    const { user: currentUser } = useAuth();

    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [creating, setCreating] = useState(false);

    const fetchProjects = async () => {
        try {
            setLoading(true);
            setError("");

            const projectsRes = await api.get("/projects");

            setProjects(
                Array.isArray(projectsRes.data) ? projectsRes.data : []
            );
        } catch (err) {
            console.error("Fetch projects error:", err);

            if (err.response?.status === 401) {
                navigate("/login", { replace: true });
                return;
            }

            setError(
                err.response?.data?.message ||
                "Failed to fetch projects."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProjects();
    }, []);

    const handleCreateProject = async (e) => {
        e.preventDefault();

        try {
            setCreating(true);

            await api.post("/projects", {
                name: name.trim(),
                description: description.trim() || undefined
            });

            setName("");
            setDescription("");

            toast.success("Project created successfully!");

            await fetchProjects();
        } catch (err) {
            console.error("Create project error:", err);

            const message =
                err.response?.data?.message ||
                "Failed to create project. Please try again.";

            toast.error(message, {
                icon: "⚠",
                className: "bg-[#171717] border border-[#383838] text-[#E5E5E5]"
            });
        } finally {
            setCreating(false);
        }
    };

    const getProjectRole = (project) => {
        const currentUserId = currentUser?._id || currentUser?.id;

        if (!currentUserId) return "member";

        const ownerId = (
            project.owner?._id ||
            project.owner
        )?.toString();

        if (ownerId === currentUserId.toString()) {
            return "owner";
        }

        const role = project.roles?.find(
            (item) =>
                (item.user?._id || item.user)?.toString() ===
                currentUserId.toString()
        );

        return role?.role || "member";
    };

    return (
        <div className="w-full space-y-6">
            <header className="border-b border-[#262626] pb-5">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-xs font-medium uppercase tracking-wider text-[#737373]">
                            Your Projects
                        </p>

                        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#F5F5F5]">
                            Create and Explore
                        </h1>

                        <p className="mt-1.5 text-sm text-[#737373]">
                            Create new projects and explore your existing ones.
                        </p>
                    </div>

                    <Link
                        to="/dashboard"
                        className="inline-flex w-fit items-center gap-2 rounded-md border border-[#262626] bg-[#0B0B0B] px-3.5 py-2 text-sm font-medium text-[#E5E5E5] transition-colors hover:border-[#404040] hover:bg-[#151515]"
                    >
                        <FiGrid className="h-4 w-4 text-[#A3A3A3]" />
                        Back to Dashboard
                    </Link>
                </div>
            </header>

            <div className="flex min-w-0 flex-col gap-4">
                <ProjectCreateForm
                    name={name}
                    setName={setName}
                    description={description}
                    setDescription={setDescription}
                    creating={creating}
                    onSubmit={handleCreateProject}
                />

                <ProjectList
                    projects={projects}
                    loading={loading}
                    error={error}
                    onRetry={fetchProjects}
                    getProjectRole={getProjectRole}
                />
            </div>
        </div>
    );
}

export default YourProjects;