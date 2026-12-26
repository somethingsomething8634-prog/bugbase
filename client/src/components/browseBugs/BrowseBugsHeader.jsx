import { Link } from "react-router-dom";
import { LuWorkflow } from "react-icons/lu";

function BrowseBugsHeader({ project, projectId }) {
    return (
        <header className="border-b border-[#262626] pb-5">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wider text-[#737373]">
                        Browse Bugs
                    </p>

                    <h1 className="mt-2 break-words text-2xl font-semibold tracking-tight text-[#F5F5F5]">
                        {project?.name || "Project"}
                    </h1>

                    <p className="mt-1.5 text-sm text-[#737373]">
                        Search, filter and explore bugs reported in this project.
                    </p>
                </div>

                <div className="flex w-fit flex-wrap items-center gap-2">
                    <Link
                        to={`/projects/${projectId}`}
                        className="inline-flex items-center gap-2 rounded-md border border-[#262626] bg-[#0B0B0B] px-3.5 py-2 text-sm font-medium text-[#E5E5E5] transition-colors hover:border-[#404040] hover:bg-[#151515]"
                    >
                        <LuWorkflow className="h-4 w-4 text-[#A3A3A3]" />
                        Project Workspace
                    </Link>

                    <Link
                        to={`/projects/${projectId}/bugs/new`}
                        className="inline-flex items-center gap-2 rounded-md border border-[#262626] bg-[#0B0B0B] px-3.5 py-2 text-sm font-medium text-[#E5E5E5] transition-colors hover:border-[#404040] hover:bg-[#151515]"
                    >
                        <span className="text-base leading-none text-[#A3A3A3]">
                            +
                        </span>
                        Report New Bug
                    </Link>
                </div>
            </div>
        </header>
    );
}

export default BrowseBugsHeader;