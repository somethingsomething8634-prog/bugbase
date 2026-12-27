import { Link } from "react-router-dom";
import { FiFolder } from "react-icons/fi";
import { LuFolderSearch } from "react-icons/lu";

function YourProjects({ projects }) {
    return (
        <div className="rounded-lg border border-[#262626] bg-[#0B0B0B] p-4">
            <div className="mb-4">
                <h2 className="text-base font-semibold tracking-tight text-[#F5F5F5]">
                    Your Projects
                </h2>

                <p className="mt-1 text-sm text-[#8A8A8A]">
                    Take a look at your projects.
                </p>
            </div>

            {projects.length === 0 ? (
                <div className="flex min-h-[100px] flex-col items-center justify-center rounded-md border border-[#262626] bg-[#101010] px-4 py-6 text-center">
                    <LuFolderSearch className="mb-2.5 h-5 w-5 text-[#707070]" />

                    <p className="text-sm font-medium text-[#8A8A8A]">
                        No projects joined yet.
                    </p>
                </div>
            ) : (
                <div className="space-y-2">
                    {projects.slice(0, 4).map((project) => (
                        <Link
                            key={project._id}
                            to={`/projects/${project._id}/bugs`}
                            className="group block rounded-md border border-[#262626] bg-[#101010] p-3 transition-all duration-200 hover:-translate-y-1 hover:border-[#404040] hover:bg-[#151515] hover:shadow-lg hover:shadow-black/20"
                        >
                            <div className="flex items-center justify-between gap-3">
                                <div className="min-w-0 flex-1">
                                    <h3 className="truncate text-sm font-medium text-[#E5E5E5] transition-colors group-hover:text-white">
                                        {project.name}
                                    </h3>

                                    <p className="mt-1 line-clamp-1 text-xs text-[#707070]">
                                        {project.description || "No description"}
                                    </p>
                                </div>

                                <FiFolder className="h-4 w-4 shrink-0 text-[#707070] transition-colors group-hover:text-[#A3A3A3]" />
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}

export default YourProjects;
