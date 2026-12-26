
import { Link } from "react-router-dom";
import { LuBug } from "react-icons/lu";

function BugHeader({
    bug,
    projectId,
    canDelete,
    deleting,
    onDelete,
    conflictError,
    masterBugId,
    masterBugTitle,
}) {
    return (
        <header className="border-b border-[#262626] pb-5">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wider text-[#737373]">
                        Bug Workspace
                    </p>

                    <h1 className="break-words text-2xl font-semibold tracking-tight text-[#F5F5F5]">
                        {bug?.title || "Bug Details"}
                    </h1>

                    <p className="mt-1.5 text-sm text-[#858585]">
                        View bug details, track status, and collaborate on
                        resolving issues.
                    </p>
                </div>

                <div className="flex w-fit flex-wrap items-center gap-3">
                    <Link
                        to={`/projects/${projectId}/bugs`}
                        className="inline-flex w-fit items-center gap-2 rounded-md border border-[#262626] bg-[#0B0B0B] px-3.5 py-2 text-sm font-medium text-[#E5E5E5] transition-colors hover:border-[#404040] hover:bg-[#151515]"
                    >
                        <LuBug className="h-4 w-4 text-[#A3A3A3]" />
                        Back to Bugs
                    </Link>

                    {canDelete && (
                        <button
                            type="button"
                            onClick={onDelete}
                            disabled={deleting}
                            className="inline-flex items-center gap-2 rounded-md border border-[#262626] bg-[#E5E5E5] px-3.5 py-2 text-sm font-medium text-[#0A0A0A] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {deleting ? "Deleting..." : "Delete Bug"}
                        </button>
                    )}
                </div>
            </div>
        </header>
    );
}

export default BugHeader;
