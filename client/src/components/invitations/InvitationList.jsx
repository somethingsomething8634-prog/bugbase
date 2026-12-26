import InvitationCard from "./InvitationCard";

function InvitationList({
    invitations,
    processingId,
    processingAction,
    onAction,
    formatDate,
}) {
    return (
        <div className="max-h-[420px] space-y-3 overflow-y-auto pr-2 custom-scrollbar">
            {invitations.map((invitation) => (
                <InvitationCard
                    key={invitation._id}
                    invitation={invitation}
                    processingId={processingId}
                    processingAction={processingAction}
                    onAction={onAction}
                    formatDate={formatDate}
                />
            ))}
        </div>
    );
}

export default InvitationList;