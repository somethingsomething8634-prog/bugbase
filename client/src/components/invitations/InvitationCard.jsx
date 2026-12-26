import { LuCalendarDays, LuClock } from "react-icons/lu";

function InvitationCard({
    invitation,
    processingId,
    processingAction,
    onAction,
    formatDate,
}) {
    if (!invitation) return null;

    const isProcessing = processingId === invitation._id;
    const isDisabled = processingId !== null;

    return (
        <article className="rounded-lg border border-[#262626] bg-[#111111] px-4 py-3 transition-colors hover:border-[#383838]">
            <div className="min-w-0">
                <h3 className="truncate text-sm font-semibold tracking-tight text-[#F5F5F5]">
                    {invitation.project?.name || "Project unavailable"}
                </h3>
            </div>

            <div className="mt-3 flex min-w-0 items-center justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-[11px] text-[#737373]">
                        Invited by
                    </p>

                    <p className="mt-0.5 truncate text-sm font-medium text-[#D4D4D4]">
                        {invitation.invitedBy?.name || "Unknown user"}
                    </p>

                    {invitation.invitedBy?.email && (
                        <p className="truncate text-xs text-[#737373]">
                            {invitation.invitedBy.email}
                        </p>
                    )}
                </div>

                <div className="flex shrink-0 gap-4 text-right">
                    <div>
                        <p className="text-[11px] text-[#737373]">
                            Received
                        </p>

                        <p className="mt-0.5 flex items-center justify-end gap-1.5 text-xs text-[#B3B3B3]">
                            <LuCalendarDays className="h-3.5 w-3.5 text-[#737373]" />
                            {formatDate(invitation.createdAt)}
                        </p>
                    </div>

                    <div>
                        <p className="text-[11px] text-[#737373]">
                            Expires
                        </p>

                        <p className="mt-0.5 flex items-center justify-end gap-1.5 text-xs text-[#B3B3B3]">
                            <LuClock className="h-3.5 w-3.5 text-[#737373]" />
                            {formatDate(invitation.expiresAt)}
                        </p>
                    </div>
                </div>
            </div>

            <div className="mt-3 flex justify-end gap-2 border-t border-[#262626] pt-3">
                <button
                    type="button"
                    onClick={() => onAction(invitation._id, "reject")}
                    disabled={isDisabled}
                    className="rounded-md border border-[#303030] bg-[#151515] px-3 py-1.5 text-xs font-medium text-[#A3A3A3] transition-colors hover:border-[#454545] hover:bg-[#1A1A1A] hover:text-[#F5F5F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#555555] disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {isProcessing && processingAction === "reject"
                        ? "Rejecting..."
                        : "Reject"}
                </button>

                <button
                    type="button"
                    onClick={() => onAction(invitation._id, "accept")}
                    disabled={isDisabled}
                    className="rounded-md bg-[#E5E5E5] px-3.5 py-1.5 text-xs font-semibold text-[#171717] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#737373] disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {isProcessing && processingAction === "accept"
                        ? "Accepting..."
                        : "Accept"}
                </button>
            </div>
        </article>
    );
}

export default InvitationCard;