import ProjectCard from "./ProjectCard";
import { LuFolderSearch, LuCircleAlert } from "react-icons/lu";

function ProjectList({
    projects,
    loading,
    error,
    onRetry,
    getProjectRole
}) {
    return (
        <section className="flex min-w-0 flex-col space-y-4 rounded-lg border border-[#262626] bg-[#0B0B0B] p-4">
            <div className="flex min-w-0 items-center justify-between gap-3">
                <div className="min-w-0">
                    <h2 className="text-sm font-semibold tracking-tight text-[#F5F5F5]">
                        All Projects
                    </h2>

                    <p className="mt-1 text-xs text-[#737373]">
                        Your joined project workspaces.
                    </p>
                </div>

                <span className="shrink-0 rounded-md border border-[#262626] bg-[#0B0B0B] px-2.5 py-1.5 text-xs font-medium tabular-nums text-[#A3A3A3]">
                    {projects.length} {projects.length === 1 ? "Project" : "Projects"}
                </span>
            </div>

            {loading ? (
                <div className="rounded-lg border border-[#262626] bg-[#101010] p-8 text-center">
                    <p className="animate-pulse text-xs text-[#737373]">
                        Loading projects...
                    </p>
                </div>
            ) : error ? (
                <div className="flex flex-col items-center justify-center rounded-lg border border-[#262626] bg-[#101010] px-5 py-10 text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-xl border border-[#262626] bg-[#171717]">
                        <LuCircleAlert className="h-8 w-8 text-[#A3A3A3]" />
                    </div>

                    <h3 className="mt-5 text-lg font-semibold text-[#F5F5F5]">
                        Unable to load projects
                    </h3>

                    <p className="mt-2 max-w-md text-sm leading-6 text-[#888888]">
                        {error}
                    </p>

                    <button
                        type="button"
                        onClick={onRetry}
                        className="mt-6 rounded-md bg-[#E5E5E5] px-4 py-2.5 text-sm font-medium text-[#050505] transition hover:bg-[#D4D4D4]"
                    >
                        Try Again
                    </button>
                </div>
            ) : projects.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-lg border border-[#262626] bg-[#101010] px-5 py-10 text-center">
                    <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg border border-[#262626] bg-[#0B0B0B] text-[#737373]">
                        <LuFolderSearch size={21} strokeWidth={1.6} />
                    </div>

                    <h3 className="text-center text-sm font-medium text-[#E5E5E5]">
                        No projects yet
                    </h3>

                    <p className="mx-auto mt-1.5 max-w-sm text-center text-xs leading-relaxed text-[#737373]">
                        Create your project using the form to start organizing bugs and debugging work.
                    </p>
                </div>
            ) : (
                <div className="custom-scrollbar max-h-[420px] min-w-0 space-y-3 overflow-y-auto overscroll-contain pr-1">
                    {projects.map((project) => (
                        <ProjectCard
                            key={project._id}
                            project={project}
                            role={getProjectRole(project)}
                        />
                    ))}
                </div>
            )}
        </section>
    );
}

export default ProjectList;