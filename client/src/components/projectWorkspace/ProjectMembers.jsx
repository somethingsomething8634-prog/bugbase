import { useState } from "react";
import { FiUserPlus, FiUserX } from "react-icons/fi";
import { LuUserCog, LuUsers } from "react-icons/lu";

export function ProjectInvitation({
    canManageProject,
    memberEmail,
    setMemberEmail,
    addingMember,
    onAddMember,
}) {
    const [emailError, setEmailError] = useState("");

    const handleInviteSubmit = (e) => {
        e.preventDefault();

        const trimmedEmail = memberEmail.trim();

        if (!trimmedEmail) {
            setEmailError("Email address is required.");
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(trimmedEmail)) {
            setEmailError("Please enter a valid email address.");
            return;
        }

        setEmailError("");
        onAddMember(e);
    };

    if (!canManageProject) return null;

    return (
        <section className="min-w-0 rounded-lg border border-[#262626] bg-[#0B0B0B] p-4 sm:p-5">
            <div className="mb-4">
                <h2 className="text-sm font-semibold tracking-tight text-[#F5F5F5]">
                    Invite Team Members
                </h2>

                <p className="mt-1 text-xs leading-relaxed text-[#858585]">
                    Add people to this project using their email address.
                </p>
            </div>

            <form onSubmit={handleInviteSubmit} noValidate>
                <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                        type="email"
                        spellCheck={false}
                        value={memberEmail}
                        onChange={(e) => {
                            setMemberEmail(e.target.value);
                            setEmailError("");
                        }}
                        aria-invalid={!!emailError}
                        aria-describedby={
                            emailError ? "invite-email-error" : undefined
                        }
                        placeholder="developer@example.com"
                        className={`min-w-0 flex-1 rounded-md border bg-[#090909] px-3 py-2.5 text-xs text-[#F5F5F5] outline-none transition-colors placeholder:text-[#666666] hover:border-[#404040] focus:border-[#666666] focus:ring-1 focus:ring-[#404040] ${emailError
                                ? "border-[#555555]"
                                : "border-[#292929]"
                            }`}
                    />

                    <button
                        type="submit"
                        disabled={addingMember}
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-[#E5E5E5] px-3.5 py-2.5 text-xs font-semibold text-[#111111] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#737373] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <FiUserPlus className="h-3.5 w-3.5" />
                        {addingMember ? "Sending..." : "Send Invite"}
                    </button>
                </div>

                {emailError && (
                    <p
                        id="invite-email-error"
                        className="mt-2 text-xs text-[#A3A3A3]"
                    >
                        {emailError}
                    </p>
                )}
            </form>

            <p className="mt-2 text-[11px] leading-relaxed text-[#737373]">
                Only registered Bugbase users can be invited.
            </p>
        </section>
    );
}

function ProjectMembers({
    projectMembers,
    getUserId,
    getMemberRole,
    memberActionById,
    currentUserId,
    canManageMember,
    onToggleRole,
    onRemoveMember,
}) {
    return (
        <section className="flex min-w-0 flex-col rounded-lg border border-[#262626] bg-[#0B0B0B] p-4 sm:p-5">
            <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                    <h2 className="text-sm font-semibold tracking-tight text-[#F5F5F5]">
                        Project Members
                    </h2>

                    <p className="mt-1 text-xs leading-relaxed text-[#858585]">
                        Manage who has access to this project.
                    </p>
                </div>

                <span className="shrink-0 rounded-md border border-[#303030] bg-[#141414] px-2.5 py-1 text-[11px] font-medium tabular-nums text-[#B0B0B0]">
                    {projectMembers.length} Members
                </span>
            </div>

            <div className="mb-3">
                <p className="text-xs font-medium text-[#A3A3A3]">
                    All Members
                </p>
            </div>

            <div className="custom-scrollbar max-h-[420px] space-y-2 overflow-y-auto overscroll-contain pr-1">
                {projectMembers.length > 0 ? (
                    projectMembers.map((member) => {
                        const memberId = getUserId(member);
                        const roleName = getMemberRole(memberId);
                        const memberAction = memberActionById[memberId];

                        const isCurrentUser =
                            memberId === currentUserId?.toString();

                        const canManageThisMember =
                            !isCurrentUser && canManageMember(memberId);

                        return (
                            <div
                                key={memberId}
                                className="rounded-md border border-[#262626] bg-[#101010] p-3 transition-colors hover:border-[#383838]"
                            >
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex min-w-0 items-center gap-3">
                                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#303030] bg-[#191919] text-xs font-semibold uppercase text-[#D4D4D4]">
                                            {member.name?.charAt(0) || "U"}
                                        </div>

                                        <div className="min-w-0">
                                            <p className="truncate text-xs font-semibold text-[#E5E5E5]">
                                                {member.name}
                                                {isCurrentUser && (
                                                    <span className="ml-1.5 font-normal text-[#737373]">
                                                        (You)
                                                    </span>
                                                )}
                                            </p>

                                            <p className="mt-1 truncate text-[11px] text-[#737373]">
                                                {member.email}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
                                        <span
                                            className={`rounded-full border px-2 py-1 text-[10px] font-medium capitalize ${roleName === "owner"
                                                    ? "border-[#555555] bg-[#1A1A1A] text-[#F5F5F5]"
                                                    : roleName === "admin"
                                                        ? "border-[#404040] bg-[#171717] text-[#D4D4D4]"
                                                        : "border-[#303030] bg-[#101010] text-[#A3A3A3]"
                                                }`}
                                        >
                                            {roleName}
                                        </span>

                                        {canManageThisMember && (
                                            <>
                                                <button
                                                    type="button"
                                                    disabled={!!memberAction}
                                                    onClick={() =>
                                                        onToggleRole(
                                                            memberId,
                                                            roleName
                                                        )
                                                    }
                                                    className="inline-flex items-center gap-1.5 rounded-md border border-[#303030] bg-[#141414] px-2.5 py-1.5 text-[11px] font-medium text-[#A3A3A3] transition-colors hover:border-[#484848] hover:bg-[#1D1D1D] hover:text-[#F5F5F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#555555] disabled:cursor-not-allowed disabled:opacity-40"
                                                >
                                                    <LuUserCog className="h-3.5 w-3.5" />
                                                    {memberAction === "role"
                                                        ? "Updating..."
                                                        : roleName === "admin"
                                                            ? "Make Member"
                                                            : "Make Admin"}
                                                </button>

                                                <button
                                                    type="button"
                                                    disabled={!!memberAction}
                                                    onClick={() =>
                                                        onRemoveMember(memberId)
                                                    }
                                                    className="inline-flex items-center gap-1.5 rounded-md border border-[#303030] bg-[#141414] px-2.5 py-1.5 text-[11px] font-medium text-[#A3A3A3] transition-colors hover:border-[#484848] hover:bg-[#1D1D1D] hover:text-[#F5F5F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#555555] disabled:cursor-not-allowed disabled:opacity-40"
                                                >
                                                    <FiUserX className="h-3.5 w-3.5" />
                                                    {memberAction === "remove"
                                                        ? "Removing..."
                                                        : "Remove"}
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                ) : (
                    <div className="flex flex-col items-center rounded-md border border-[#262626] bg-[#101010] px-4 py-10 text-center">
                        <LuUsers className="mb-3 h-5 w-5 text-[#666666]" />

                        <p className="text-xs font-medium text-[#A3A3A3]">
                            No project members found.
                        </p>
                    </div>
                )}
            </div>
        </section>
    );
}

export default ProjectMembers;