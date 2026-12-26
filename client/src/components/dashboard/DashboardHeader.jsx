import { Link } from "react-router-dom";
import { FiFolder } from "react-icons/fi";

function DashboardHeader() {
    return (
        <header className="border-b border-[#262626] pb-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="mb-2 text-xs font-medium uppercase tracking-wider text-[#737373]">
                        Dashboard
                    </p>

                    <h1 className="break-words text-2xl font-semibold tracking-tight text-[#F5F5F5]">
                        Projects & Bugs
                    </h1>

                    <p className="mt-1.5 text-sm text-[#858585]">
                        Have a quick look at your projects and bugs.
                    </p>
                </div>

                <Link
                    to="/projects"
                    className="inline-flex w-fit items-center gap-2 rounded-md border border-[#262626] bg-[#0B0B0B] px-3.5 py-2 text-sm font-medium text-[#E5E5E5] transition-colors hover:border-[#404040] hover:bg-[#151515]"
                >
                    <FiFolder className="h-4 w-4 text-[#A3A3A3]" />
                    Manage Projects
                </Link>
            </div>
        </header>
    );
}

export default DashboardHeader;