import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { LuMail, LuRefreshCw } from "react-icons/lu";

import api from "../api/axios";
import socket from "../socket";

import InvitationList from "../components/invitations/InvitationList";
import InvitationEmptyState from "../components/invitations/InvitationEmptyState";

const formatDate = (date) => {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "Date unavailable";
    }

    return parsedDate.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
};

function Invitations() {
    const [invitations, setInvitations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [processingId, setProcessingId] = useState(null);
    const [processingAction, setProcessingAction] = useState(null);

    const fetchInvitations = useCallback(async (showLoading = true) => {
        try {
            if (showLoading) {
                setLoading(true);
            }

            setError("");

            const response = await api.get("/invitations");

            const invitationList = Array.isArray(response.data)
                ? response.data
                : response.data.invitations || [];

            setInvitations(invitationList);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load invitations."
            );
        } finally {
            if (showLoading) {
                setLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        fetchInvitations();
    }, [fetchInvitations]);

    useEffect(() => {
        const handleInvitationsUpdated = () => {
            fetchInvitations(false);
        };

        socket.on("invitations-updated", handleInvitationsUpdated);

        return () => {
            socket.off("invitations-updated", handleInvitationsUpdated);
        };
    }, [fetchInvitations]);

    const handleInvitation = async (invitationId, action) => {
        try {
            setProcessingId(invitationId);
            setProcessingAction(action);
            setError("");

            await api.patch(`/invitations/${invitationId}/${action}`);

            setInvitations((previous) =>
                previous.filter(
                    (invitation) => invitation._id !== invitationId
                )
            );

            const successMessage =
                action === "accept"
                    ? "Invitation accepted successfully!"
                    : "Invitation rejected.";

            toast.success(successMessage);
        } catch (err) {
            const errorMessage =
                err.response?.data?.message ||
                `Failed to ${action} invitation.`;

            toast.error(errorMessage);

            fetchInvitations();
        } finally {
            setProcessingId(null);
            setProcessingAction(null);
        }
    };

    return (
        <div className="w-full space-y-5">
            <header className="border-b border-[#262626] pb-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div className="min-w-0">
                        <p className="text-xs font-medium uppercase tracking-wider text-[#737373]">
                            Invitations
                        </p>

                        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#F5F5F5]">
                            Collaboration Requests
                        </h1>

                        <p className="mt-1.5 text-sm text-[#858585]">
                            Review invitations you've received to collaborate
                            on projects.
                        </p>
                    </div>

                    <div className="flex w-fit shrink-0 items-center gap-2 rounded-md border border-[#262626] bg-[#0B0B0B] px-3 py-1.5">
                        <LuMail className="h-4 w-4 text-[#A3A3A3]" />

                        <span className="text-xs text-[#A3A3A3]">
                            Pending
                        </span>

                        <span className="rounded border border-[#303030] bg-[#151515] px-2 py-0.5 text-xs font-medium tabular-nums text-[#F5F5F5]">
                            {invitations.length}
                        </span>
                    </div>
                </div>
            </header>

            {error && (
                <div
                    role="alert"
                    className="rounded-lg border border-[#383838] bg-[#101010] px-4 py-3"
                >
                    <p className="text-sm font-medium text-[#F5F5F5]">
                        Unable to load invitations
                    </p>

                    <p className="mt-1 text-xs text-[#858585]">
                        {error}
                    </p>

                    <button
                        type="button"
                        onClick={() => fetchInvitations()}
                        className="mt-3 inline-flex items-center gap-2 rounded-md border border-[#303030] bg-[#171717] px-3 py-1.5 text-xs font-medium text-[#D4D4D4] transition-colors hover:border-[#454545] hover:bg-[#202020] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#737373]"
                    >
                        <LuRefreshCw className="h-3.5 w-3.5" />
                        Try again
                    </button>
                </div>
            )}

            {loading ? (
                <div className="flex min-h-[280px] flex-col items-center justify-center rounded-lg border border-[#262626] bg-[#0B0B0B]">
                    <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#262626] border-t-[#F5F5F5]" />

                    <p className="mt-3 text-sm text-[#858585]">
                        Loading invitations...
                    </p>
                </div>
            ) : invitations.length === 0 ? (
                <InvitationEmptyState />
            ) : (
                <section className="overflow-hidden rounded-lg border border-[#262626] bg-[#0B0B0B]">
                    <div className="flex items-center justify-between border-b border-[#262626] px-4 py-3 sm:px-5">
                        <div>
                            <h2 className="text-sm font-semibold text-[#F5F5F5]">
                                Your pending invitations
                            </h2>

                            <p className="mt-1 text-xs text-[#737373]">
                                Review and respond to your project invitations.
                            </p>
                        </div>
                    </div>

                    <div className="p-4">
                        <InvitationList
                            invitations={invitations}
                            processingId={processingId}
                            processingAction={processingAction}
                            onAction={handleInvitation}
                            formatDate={formatDate}
                        />
                    </div>
                </section>
            )}
        </div>
    );
}

export default Invitations;