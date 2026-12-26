import { Link } from "react-router-dom";
import { FiUsers } from "react-icons/fi";

const getProjectMemberCount = (project) => {
    const memberIds = new Set(
        (project.members || []).map((member) =>
            (member?._id || member)?.toString()
        )
    );

    const ownerId = (
        project.owner?._id || project.owner
    )?.toString();

    if (ownerId) {
        memberIds.add(ownerId);
    }

    return memberIds.size;
};

function ProjectCard({ project, role }) {
    const memberCount = getProjectMemberCount(project);

    const createdDate = project.createdAt
        ? new Date(project.createdAt)
        : null;

    const formattedCreatedDate =
        createdDate && !Number.isNaN(createdDate.getTime())
            ? createdDate.toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
            })
            : null;

    const roleStyles =
        role === "owner"
            ? "bg-[#303030] text-[#E5E5E5]"
            : role === "admin"
                ? "bg-[#292929] text-[#D4D4D4]"
                : "bg-[#252525] text-[#D4D4D4]";

    const buttonBase =
        "inline-flex h-[34px] shrink-0 items-center justify-center rounded-lg px-3 text-[13px] font-semibold transition-colors focus-visible:outline-none";

    return (
        <article className="relative z-0 first:mt-0.5 min-w-0 rounded-xl border border-[#262626] bg-[#111111] p-3 transition-all duration-200 ease-out hover:z-10 hover:-translate-y-[2px] hover:border-[#404040] hover:bg-[#151515] hover:shadow-[0_6px_18px_rgba(0,0,0,0.25)]">
            <div className="flex min-w-0 items-center justify-between gap-3">
                <h3 className="min-w-0 break-words text-[17px] font-semibold tracking-tight text-[#E5E5E5] [overflow-wrap:anywhere]">
                    {project.name}
                </h3>

                <div className="flex shrink-0 items-center gap-2.5">
                    <div className="flex items-center gap-1.5 text-[13px] text-[#A3A3A3]">
                        <FiUsers className="h-4 w-4 text-[#858585]" />

                        <span className="tabular-nums">
                            {memberCount}{" "}
                            {memberCount === 1 ? "Member" : "Members"}
                        </span>
                    </div>

                    <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${roleStyles}`}
                    >
                        {role}
                    </span>
                </div>
            </div>

            <p className="mt-1 line-clamp-2 break-words text-[13px] leading-[19px] text-[#858585] [overflow-wrap:anywhere]">
                {project.description || "No description provided."}
            </p>

            <div className="mt-4 flex min-w-0 items-center justify-between gap-3">
                <div className="min-w-0 text-xs text-[#858585]">
                    {formattedCreatedDate}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                    <Link
                        to={`/projects/${project._id}`}
                        className={`${buttonBase} bg-[#E5E5E5] text-[#111111] hover:bg-white focus-visible:ring-2 focus-visible:ring-[#737373]`}
                    >
                        Workspace
                    </Link>

                    <Link
                        to={`/projects/${project._id}/bugs`}
                        className={`${buttonBase} border border-[#353535] bg-transparent text-[#D4D4D4] hover:border-[#555555] hover:bg-[#202020] hover:text-white focus-visible:ring-2 focus-visible:ring-[#555555]`}
                    >
                        View Bugs
                    </Link>
                </div>
            </div>
        </article>
    );
}

export default ProjectCard;