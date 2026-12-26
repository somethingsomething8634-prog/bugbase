import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import {
    LuUsers,
    LuUserCog,
    LuUserRoundCheck,
    LuUserPen,
    LuCalendarDays,
    LuCircleAlert,
} from "react-icons/lu";

import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

import ProjectHeader from "../components/projectWorkspace/ProjectHeader";
import ProjectManagement from "../components/projectWorkspace/ProjectManagement";
import ProjectAccess from "../components/projectWorkspace/ProjectAccess";
import ProjectMembers, {
    ProjectInvitation,
} from "../components/projectWorkspace/ProjectMembers";
import ConfirmationModal from "../components/ConfirmationModal";

function ProjectWorkspace() {
    const { projectId } = useParams();
    const navigate = useNavigate();
    const { user: currentUser } = useAuth();

    const [project, setProject] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [updating, setUpdating] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [leaving, setLeaving] = useState(false);

    const [memberEmail, setMemberEmail] = useState("");
    const [addingMember, setAddingMember] = useState(false);

    const [selectedOwnerId, setSelectedOwnerId] = useState("");
    const [transferring, setTransferring] = useState(false);

    const [memberActionById, setMemberActionById] = useState({});
    const [confirmation, setConfirmation] = useState(null);

    const fetchRequestRef = useRef(0);

    const fetchProject = useCallback(async () => {
        const requestId = ++fetchRequestRef.current;

        try {
            setLoading(true);
            setError("");
            setProject(null);

            const projectRes = await api.get(`/projects/${projectId}`);
            const projectData = projectRes.data?.project || projectRes.data;

            if (requestId !== fetchRequestRef.current) return;

            setProject(projectData);
            setName(projectData.name || "");
            setDescription(projectData.description || "");
        } catch (err) {
            if (requestId !== fetchRequestRef.current) return;

            console.error("Fetch project details error:", err);

            if (err.response?.status === 401) {
                navigate("/login", { replace: true });
                return;
            }

            setError(
                err.response?.data?.message ||
                "Failed to load project details."
            );
        } finally {
            if (requestId === fetchRequestRef.current) {
                setLoading(false);
            }
        }
    }, [projectId, navigate]);

    useEffect(() => {
        if (projectId) fetchProject();

        return () => {
            fetchRequestRef.current += 1;
        };
    }, [projectId, fetchProject]);

    const currentUserId = currentUser?._id || currentUser?.id;

    const getUserId = (user) => (user?._id || user)?.toString();

    const ownerId = getUserId(project?.owner);

    const projectMembers = useMemo(() => {
        const members = project?.members || [];

        if (!project?.owner || !ownerId) return members;

        const ownerAlreadyIncluded = members.some(
            (member) => getUserId(member) === ownerId
        );

        return ownerAlreadyIncluded
            ? members
            : [...members, project.owner];
    }, [project?.members, project?.owner, ownerId]);

    const isOwner =
        !!currentUserId && ownerId === currentUserId.toString();

    const currentUserRole = project?.roles?.find(
        (item) => getUserId(item.user) === currentUserId?.toString()
    )?.role;

    const isAdmin = !isOwner && currentUserRole === "admin";
    const canManageProject = isOwner || isAdmin;

    const eligibleOwners = projectMembers.filter(
        (member) => getUserId(member) !== ownerId
    );

    const getMemberRole = (memberId) => {
        const memberIdString = getUserId(memberId);

        if (memberIdString === ownerId) return "owner";

        return (
            project?.roles?.find(
                (item) => getUserId(item.user) === memberIdString
            )?.role || "member"
        );
    };

    const canManageMember = (memberId) => {
        const targetRole = getMemberRole(memberId);

        if (targetRole === "owner") return false;
        if (isOwner) return true;

        return isAdmin && targetRole === "member";
    };

    const handleUpdateProject = async (e) => {
        e.preventDefault();

        if (!canManageProject || updating) return;

        try {
            setUpdating(true);

            const res = await api.patch(`/projects/${projectId}`, {
                name: name.trim(),
                description: description.trim(),
            });

            const updatedProject = res.data.project || res.data;

            setProject(updatedProject);
            setName(updatedProject.name || "");
            setDescription(updatedProject.description || "");

            toast.success("Project updated successfully!");
        } catch (err) {
            toast.error(
                err.response?.data?.message ||
                "Failed to update project."
            );
        } finally {
            setUpdating(false);
        }
    };

    const handleDeleteProject = () => {
        if (!isOwner || deleting) return;

        setConfirmation({
            title: "Delete Project?",
            message:
                "Are you sure you want to permanently delete this project? " +
                "All the associated data will also be deleted. " +
                "This action cannot be undone.",
            confirmText: "Delete Permanently",
            onConfirm: async () => {
                setConfirmation(null);

                try {
                    setDeleting(true);

                    await api.delete(`/projects/${projectId}`);

                    toast.success("Project deleted successfully!");
                    navigate("/projects", { replace: true });
                } catch (err) {
                    toast.error(
                        err.response?.data?.message ||
                        "Failed to delete project."
                    );
                    setDeleting(false);
                }
            },
        });
    };

    const handleTransferOwnership = () => {
        if (!isOwner || !selectedOwnerId || transferring) return;

        const selectedMember = eligibleOwners.find(
            (member) => getUserId(member) === selectedOwnerId
        );

        if (!selectedMember) return;

        setConfirmation({
            title: "Transfer Ownership?",
            message:
                `Are you sure you want to transfer ownership to ${selectedMember.name}? ` +
                "You will become a Member of this project.",
            confirmText: "Transfer Ownership",
            onConfirm: async () => {
                setConfirmation(null);

                try {
                    setTransferring(true);

                    const res = await api.patch(
                        `/projects/${projectId}/transfer-ownership`,
                        { newOwnerId: selectedOwnerId }
                    );

                    setProject(res.data.project || res.data);
                    setSelectedOwnerId("");

                    toast.success(
                        "Ownership transferred successfully! You are now a Member."
                    );
                } catch (err) {
                    toast.error(
                        err.response?.data?.message ||
                        "Failed to transfer project ownership."
                    );
                } finally {
                    setTransferring(false);
                }
            },
        });
    };

    const handleLeaveProject = () => {
        if (isOwner || leaving) return;

        setConfirmation({
            title: "Leave Project?",
            message:
                "Are you sure you want to leave this project? " +
                "Your Bugs, Comments and activity history will remain.",
            confirmText: "Leave Project",
            onConfirm: async () => {
                setConfirmation(null);

                try {
                    setLeaving(true);

                    await api.delete(`/projects/${projectId}/leave`);

                    toast.success("You left the project successfully!");
                    navigate("/projects", { replace: true });
                } catch (err) {
                    toast.error(
                        err.response?.data?.message ||
                        "Failed to leave project."
                    );
                    setLeaving(false);
                }
            },
        });
    };

    const handleAddMember = async (e) => {
        e.preventDefault();

        if (!memberEmail.trim() || !canManageProject || addingMember) {
            return;
        }

        try {
            setAddingMember(true);

            await api.post(`/projects/${projectId}/invitations`, {
                email: memberEmail.trim(),
            });

            setMemberEmail("");
            toast.success("Invitation sent successfully!");
        } catch (err) {
            if (!err.response) {
                toast.error("Unable to connect to server. Please try again.");
            } else {
                toast.error(
                    err.response?.data?.message ||
                    "Failed to send invitation."
                );
            }
        } finally {
            setAddingMember(false);
        }
    };

    const handleRemoveMember = (userId) => {
        if (!canManageMember(userId) || memberActionById[userId]) return;

        const selectedMember = projectMembers.find(
            (member) => getUserId(member) === userId
        );

        if (!selectedMember) return;

        setConfirmation({
            title: "Remove Member?",
            message: `Are you sure you want to remove ${selectedMember.name} from this project?`,
            confirmText: "Remove Member",
            onConfirm: async () => {
                setConfirmation(null);

                if (memberActionById[userId]) return;

                setMemberActionById((previous) => ({
                    ...previous,
                    [userId]: "remove",
                }));

                try {
                    const res = await api.delete(
                        `/projects/${projectId}/members/${userId}`
                    );

                    setProject(res.data.project || res.data);
                    toast.success("Member removed successfully!");
                } catch (err) {
                    toast.error(
                        err.response?.data?.message ||
                        "Failed to remove member."
                    );
                } finally {
                    setMemberActionById((previous) => {
                        const updated = { ...previous };
                        delete updated[userId];
                        return updated;
                    });
                }
            },
        });
    };

    const handleToggleRole = (userId, currentRole) => {
        if (!canManageMember(userId) || memberActionById[userId]) return;
        if (!["admin", "member"].includes(currentRole)) return;

        const selectedMember = projectMembers.find(
            (member) => getUserId(member) === userId
        );

        if (!selectedMember) return;

        const newRole = currentRole === "admin" ? "member" : "admin";

        setConfirmation({
            title: "Change Member Role?",
            message: `Do you want to make ${selectedMember.name} ${newRole === "admin" ? "an admin" : "a member"
                }?`,
            confirmText: newRole === "admin" ? "Make Admin" : "Make Member",
            onConfirm: async () => {
                setConfirmation(null);

                if (memberActionById[userId]) return;

                setMemberActionById((previous) => ({
                    ...previous,
                    [userId]: "role",
                }));

                try {
                    const res = await api.patch(
                        `/projects/${projectId}/members/${userId}/role`,
                        { role: newRole }
                    );

                    setProject(res.data.project || res.data);
                    toast.success("Member role updated successfully!");
                } catch (err) {
                    toast.error(
                        err.response?.data?.message ||
                        "Failed to update role."
                    );
                } finally {
                    setMemberActionById((previous) => {
                        const updated = { ...previous };
                        delete updated[userId];
                        return updated;
                    });
                }
            },
        });
    };

    if (loading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center text-sm text-[#8A8A8A]">
                <div className="flex items-center gap-3">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#303030] border-t-[#D4D4D4]" />
                    <p>Loading project details...</p>
                </div>
            </div>
        );
    }

    if (!project) {
        return (
            <main className="flex min-h-[calc(100vh-90px)] flex-col items-center justify-center bg-[#050505] px-6 text-[#F5F5F5]">
                <div className="flex h-16 w-16 items-center justify-center rounded-xl border border-[#262626] bg-[#171717]">
                    <LuCircleAlert className="h-8 w-8 text-[#A3A3A3]" />
                </div>

                <h2 className="mt-5 text-xl font-semibold text-[#F5F5F5]">
                    Unable to load project
                </h2>

                <p className="mt-2 max-w-md text-center text-sm leading-6 text-[#888888]">
                    {error ||
                        "We couldn't retrieve this project's details. It may have been removed or a temporary issue occurred."}
                </p>

                <div className="mt-6 flex items-center gap-3">
                    <button
                        type="button"
                        onClick={() => navigate("/projects")}
                        className="rounded-md border border-[#303030] bg-[#171717] px-4 py-2.5 text-sm font-medium text-[#E5E5E5] transition hover:bg-[#222222]"
                    >
                        Back to Projects
                    </button>

                    <button
                        type="button"
                        onClick={fetchProject}
                        className="rounded-md bg-[#E5E5E5] px-4 py-2.5 text-sm font-medium text-[#050505] transition hover:bg-[#D4D4D4]"
                    >
                        Try Again
                    </button>
                </div>
            </main>
        );
    }

    const roleLabel = isOwner
        ? "Owner"
        : isAdmin
            ? "Admin"
            : "Member";

    const accessLabel = canManageProject
        ? "Manage project"
        : "View only";

    const creatorName =
        typeof project.createdBy === "object"
            ? project.createdBy?.name || "Not available"
            : "Not available";

    const createdOn = project.createdAt
        ? new Date(project.createdAt).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        })
        : "Not available";

    const summaryItems = [
        {
            label: "Members",
            value: projectMembers.length,
            description: "People in this project",
            icon: LuUsers,
        },
        {
            label: "Your Role",
            value: roleLabel,
            description: "Your role in this project",
            icon: LuUserCog,
        },
        {
            label: "Access",
            value: accessLabel,
            description: "Your project permissions",
            icon: LuUserRoundCheck,
        },
        {
            label: "Project Creator",
            value: creatorName,
            description: "Who created this project",
            icon: LuUserPen,
        },
        {
            label: "Created On",
            value: createdOn,
            description: "When this project started",
            icon: LuCalendarDays,
        },
    ];

    return (
        <main className="min-w-0 space-y-5 text-[#D4D4D4]">
            <ProjectHeader project={project} projectId={projectId} />

            <section aria-label="Project overview">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                    {summaryItems.map((item) => {
                        const Icon = item.icon;

                        return (
                            <div
                                key={item.label}
                                className="group rounded-lg border border-[#262626] bg-[#0B0B0B] p-3.5 transition-colors duration-200 hover:border-[#404040] hover:bg-[#0D0D0D]"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <p className="text-sm font-medium text-[#A3A3A3]">
                                        {item.label}
                                    </p>

                                    <Icon className="h-5 w-5 shrink-0 text-[#737373]" />
                                </div>

                                <p className="mt-3 break-words text-xl font-semibold tracking-tight text-[#F5F5F5]">
                                    {item.value}
                                </p>

                                <p className="mt-2 text-xs leading-relaxed text-[#707070]">
                                    {item.description}
                                </p>
                            </div>
                        );
                    })}
                </div>
            </section>

            <ProjectManagement
                name={name}
                setName={setName}
                description={description}
                setDescription={setDescription}
                canManageProject={canManageProject}
                isOwner={isOwner}
                updating={updating}
                deleting={deleting}
                onUpdate={handleUpdateProject}
                onDelete={handleDeleteProject}
            />

            <ProjectAccess
                project={project}
                isOwner={isOwner}
                selectedOwnerId={selectedOwnerId}
                setSelectedOwnerId={setSelectedOwnerId}
                eligibleOwners={eligibleOwners}
                getUserId={getUserId}
                transferring={transferring}
                leaving={leaving}
                onTransferOwnership={handleTransferOwnership}
                onLeaveProject={handleLeaveProject}
            />

            <ProjectInvitation
                canManageProject={canManageProject}
                memberEmail={memberEmail}
                setMemberEmail={setMemberEmail}
                addingMember={addingMember}
                onAddMember={handleAddMember}
            />

            <ProjectMembers
                projectMembers={projectMembers}
                getUserId={getUserId}
                getMemberRole={getMemberRole}
                memberActionById={memberActionById}
                currentUserId={currentUserId}
                canManageMember={canManageMember}
                onToggleRole={handleToggleRole}
                onRemoveMember={handleRemoveMember}
            />

            <ConfirmationModal
                confirmation={confirmation}
                onClose={() => setConfirmation(null)}
            />
        </main>
    );
}

export default ProjectWorkspace;