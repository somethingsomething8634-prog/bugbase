import { Link } from "react-router-dom";
import { FiFolder } from "react-icons/fi";
import { LuBug } from "react-icons/lu";

function ProjectHeader({ project, projectId }) {
    return (
        <section className="flex flex-col justify-between gap-4 border-b border-[#262626] pb-5 sm:flex-row sm:items-center">
            <div className="min-w-0">
                <div className="mb-2 flex items-center gap-2">
                    <span className="text-xs font-medium uppercase tracking-wider text-[#737373]">
                        Project Workspace
                    </span>
                </div>

                <h1 className="break-words text-2xl font-semibold tracking-tight text-[#F5F5F5]">
                    {project.name}
                </h1>

                <p className="mt-1.5 text-sm text-[#858585]">
                    Manage your project, team and access settings.
                </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Link
                    to="/projects"
                    className="inline-flex items-center justify-center gap-2 rounded-md border border-[#303030] bg-[#111111] px-3 py-2 text-xs font-medium text-[#D4D4D4] transition-colors hover:border-[#484848] hover:bg-[#191919] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#555555]"
                >
                    <FiFolder className="h-3.5 w-3.5 text-[#A3A3A3]" />
                    Projects
                </Link>

                <Link
                    to={`/projects/${projectId}/bugs`}
                    className="inline-flex items-center justify-center gap-2 rounded-md border border-[#303030] bg-[#111111] px-3 py-2 text-xs font-medium text-[#D4D4D4] transition-colors hover:border-[#484848] hover:bg-[#191919] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#555555]"
                >
                    <LuBug className="h-3.5 w-3.5 text-[#A3A3A3]" />
                    Browse Bugs
                </Link>
            </div>
        </section>
    );
}

export default ProjectHeader;