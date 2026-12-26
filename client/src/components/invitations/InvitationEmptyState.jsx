import { Link } from "react-router-dom";
import { LuMailSearch } from "react-icons/lu";

function InvitationEmptyState() {
    return (
        <div className="flex min-h-[280px] flex-col items-center justify-center rounded-lg border border-[#262626] bg-[#0B0B0B] px-6 py-10 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg border border-[#303030] bg-[#151515]">
                <LuMailSearch className="h-5 w-5 text-[#A3A3A3]" />
            </div>

            <h2 className="text-sm font-semibold tracking-tight text-[#F5F5F5]">
                No pending invitations
            </h2>

            <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[#858585]">
                No invitations at the moment.
            </p>

            <Link
                to="/dashboard"
                className="mt-4 inline-flex items-center justify-center rounded-md border border-[#303030] bg-[#151515] px-3.5 py-1.5 text-xs font-medium text-[#D4D4D4] transition-colors hover:border-[#454545] hover:bg-[#202020] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#555555]"
            >
                View Projects
            </Link>
        </div>
    );
}

export default InvitationEmptyState;