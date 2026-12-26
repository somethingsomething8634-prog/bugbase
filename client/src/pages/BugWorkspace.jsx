import { useCallback, useEffect, useRef, useState } from "react";
import {
    LuFileDigit,
    LuUserPen,
    LuActivity,
    LuGitBranch,
    LuUsers,
    LuUserRoundCheck,
    LuCircleAlert
} from "react-icons/lu";
import { toast } from "react-toastify";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import socket from "../socket";

import BugHeader from "../components/bugWorkspace/BugHeader";
import BugCollaboration from "../components/bugWorkspace/BugCollaboration";
import BugForm from "../components/bugWorkspace/BugForm";
import StackTraceAnalyzer from "../components/bugWorkspace/StackTraceAnalyzer";
import BugAttributes from "../components/bugWorkspace/BugAttributes";
import BugAttachments from "../components/bugWorkspace/BugAttachments";
import BugDuplicates from "../components/bugWorkspace/BugDuplicates";
import BugActivity from "../components/bugWorkspace/BugActivity";
import ConfirmationModal from "../components/ConfirmationModal";

const FORM_FIELDS = [
    "title",
    "description",
    "status",
    "priority",
    "severity",
    "selectedAssignees",
    "dueDate",
    "reproductionSteps",
    "expectedBehavior",
    "actualBehavior",
    "environment",
    "errorLogs",
    "investigationNotes",
    "resolutionNotes"
];

const SECTION_FIELDS = {
    details: ["title", "description"],
    diagnostics: [
        "reproductionSteps",
        "expectedBehavior",
        "actualBehavior",
        "environment",
        "errorLogs",
        "investigationNotes",
        "resolutionNotes"
    ],
    attributes: [
        "status",
        "priority",
        "severity",
        "dueDate",
        "selectedAssignees"
    ]
};

const FIELD_TO_PAYLOAD = {
    title: "title",
    description: "description",
    status: "status",
    priority: "priority",
    severity: "severity",
    selectedAssignees: "assignees",
    dueDate: "dueDate",
    reproductionSteps: "reproductionSteps",
    expectedBehavior: "expectedBehavior",
    actualBehavior: "actualBehavior",
    environment: "environment",
    errorLogs: "errorLogs",
    investigationNotes: "investigationNotes",
    resolutionNotes: "resolutionNotes"
};

const normalizeFieldValue = (field, value) => {
    if (field === "selectedAssignees") {
        return (value || []).filter(Boolean);
    }

    if (field === "dueDate") {
        return value || "";
    }

    if (typeof value === "string") {
        return value.trim();
    }

    return value;
};

const getIdValue = (value) =>
    typeof value === "object" && value !== null
        ? value._id || value.id
        : value;

const getBugFormValues = (bugData) => ({
    title: bugData.title || "",
    description: bugData.description || "",
    status: bugData.status || "open",
    priority: bugData.priority || "medium",
    severity: bugData.severity || "medium",
    selectedAssignees: (bugData.assignees || [])
        .map(getIdValue)
        .filter(Boolean),
    dueDate: bugData.dueDate
        ? bugData.dueDate.split("T")[0]
        : "",
    reproductionSteps: bugData.reproductionSteps || "",
    expectedBehavior: bugData.expectedBehavior || "",
    actualBehavior: bugData.actualBehavior || "",
    environment: bugData.environment || "",
    errorLogs: bugData.errorLogs || "",
    investigationNotes: bugData.investigationNotes || "",
    resolutionNotes: bugData.resolutionNotes || ""
});

const areFieldValuesEqual = (field, first, second) => {
    if (field === "selectedAssignees") {
        const firstIds = (first || []).map(String).sort();
        const secondIds = (second || []).map(String).sort();

        return (
            firstIds.length === secondIds.length &&
            firstIds.every((id, index) => id === secondIds[index])
        );
    }

    return (first ?? "") === (second ?? "");
};

function BugWorkspace() {
    const { bugId } = useParams();
    const navigate = useNavigate();
    const attachmentInputRef = useRef(null);

    const [currentUser, setCurrentUser] = useState(null);
    const [bug, setBug] = useState(null);
    const [projectMembers, setProjectMembers] = useState([]);
    const [projectAccessData, setProjectAccessData] = useState(null);
    const [comments, setComments] = useState([]);
    const [linkedDuplicates, setLinkedDuplicates] = useState([]);
    const [masterBugs, setMasterBugs] = useState([]);
    const [selectedMasterBug, setSelectedMasterBug] = useState("");

    const [onlineViewers, setOnlineViewers] = useState([]);

    const [bugVersion, setBugVersion] = useState(1);
    const bugVersionRef = useRef(1);

    const [savingSection, setSavingSection] = useState(null);

    const [sectionConflicts, setSectionConflicts] = useState({
        details: false,
        diagnostics: false,
        attributes: false
    });

    const [sectionConflictMessages, setSectionConflictMessages] = useState({
        details: "",
        diagnostics: "",
        attributes: ""
    });

    const serverSnapshotRef = useRef(null);
    const formValuesRef = useRef(null);
    const dirtyBaseValuesRef = useRef({});
    const latestBugRef = useRef(null);

    const selectedMasterBugSnapshotRef = useRef("");
    const selectedMasterBugDirtyRef = useRef(false);

    const [rawStackInput, setRawStackInput] = useState("");
    const [analyzingStack, setAnalyzingStack] = useState(false);
    const [stackAnalysisResult, setStackAnalysisResult] = useState(null);

    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [confirmation, setConfirmation] = useState(null);
    const [duplicateActionLoading, setDuplicateActionLoading] = useState(false);
    const [togglingInvestigation, setTogglingInvestigation] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [status, setStatus] = useState("open");
    const [priority, setPriority] = useState("medium");
    const [severity, setSeverity] = useState("medium");
    const [selectedAssignees, setSelectedAssignees] = useState([]);
    const [dueDate, setDueDate] = useState("");

    const [reproductionSteps, setReproductionSteps] = useState("");
    const [expectedBehavior, setExpectedBehavior] = useState("");
    const [actualBehavior, setActualBehavior] = useState("");
    const [environment, setEnvironment] = useState("");
    const [errorLogs, setErrorLogs] = useState("");
    const [investigationNotes, setInvestigationNotes] = useState("");
    const [resolutionNotes, setResolutionNotes] = useState("");

    const [commentMessage, setCommentMessage] = useState("");
    const [postingComment, setPostingComment] = useState(false);
    const [deletingCommentId, setDeletingCommentId] = useState(null);

    const [uploadingAttachment, setUploadingAttachment] = useState(false);
    const [deletingAttachmentId, setDeletingAttachmentId] = useState(null);

    const getId = getIdValue;

    const showActionError = () => {
        toast.error("Unable to complete the action. Please try again.");
    };

    useEffect(() => {
        if (success) {
            toast.success(success);
        }
    }, [success]);

    useEffect(() => {
        bugVersionRef.current = bugVersion;
    }, [bugVersion]);

    useEffect(() => {
        setRawStackInput("");
        setStackAnalysisResult(null);
    }, [bugId]);

    const applyFormValues = useCallback((values) => {
        setTitle(values.title);
        setDescription(values.description);
        setStatus(values.status);
        setPriority(values.priority);
        setSeverity(values.severity);
        setSelectedAssignees(values.selectedAssignees);
        setDueDate(values.dueDate);
        setReproductionSteps(values.reproductionSteps);
        setExpectedBehavior(values.expectedBehavior);
        setActualBehavior(values.actualBehavior);
        setEnvironment(values.environment);
        setErrorLogs(values.errorLogs);
        setInvestigationNotes(values.investigationNotes);
        setResolutionNotes(values.resolutionNotes);
    }, []);

    const syncFormValuesFromBug = useCallback((bugData) => {
        const values = getBugFormValues(bugData);

        serverSnapshotRef.current = values;
        formValuesRef.current = values;
        dirtyBaseValuesRef.current = {};
        latestBugRef.current = bugData;
        applyFormValues(values);

        const masterId = getIdValue(bugData.duplicateOf) || "";

        setSelectedMasterBug(masterId);
        selectedMasterBugSnapshotRef.current = masterId;
        selectedMasterBugDirtyRef.current = false;

        setSectionConflicts({
            details: false,
            diagnostics: false,
            attributes: false
        });

        setSectionConflictMessages({
            details: "",
            diagnostics: "",
            attributes: ""
        });
    }, [applyFormValues]);

    const applyRelationshipUpdate = useCallback((updatedBug) => {
        if (!updatedBug) return;

        const incomingValues = getBugFormValues(updatedBug);
        const currentValues = formValuesRef.current || incomingValues;
        const previousSnapshot =
            serverSnapshotRef.current || incomingValues;
        const dirtyBases = { ...dirtyBaseValuesRef.current };
        const mergedValues = { ...incomingValues };

        FORM_FIELDS.forEach((field) => {
            const isDirty =
                Object.prototype.hasOwnProperty.call(dirtyBases, field) ||
                !areFieldValuesEqual(
                    field,
                    currentValues[field],
                    previousSnapshot[field]
                );

            if (
                isDirty &&
                !areFieldValuesEqual(
                    field,
                    currentValues[field],
                    incomingValues[field]
                )
            ) {
                if (!Object.prototype.hasOwnProperty.call(dirtyBases, field)) {
                    dirtyBases[field] = previousSnapshot[field];
                }

                mergedValues[field] = currentValues[field];
            } else {
                delete dirtyBases[field];
            }
        });

        dirtyBaseValuesRef.current = dirtyBases;
        serverSnapshotRef.current = incomingValues;
        formValuesRef.current = mergedValues;
        applyFormValues(mergedValues);

        latestBugRef.current = updatedBug;
        setBug(updatedBug);
        setLinkedDuplicates(updatedBug.linkedDuplicates || []);

        const incomingVersion = updatedBug.version || 1;
        setBugVersion(incomingVersion);
        bugVersionRef.current = incomingVersion;

        const masterId = getIdValue(updatedBug.duplicateOf) || "";

        if (!selectedMasterBugDirtyRef.current) {
            setSelectedMasterBug(masterId);
            selectedMasterBugSnapshotRef.current = masterId;
        }
    }, [applyFormValues]);

    const applyUpdatedBug = (updatedBug) => {
        if (!updatedBug) return;

        latestBugRef.current = updatedBug;
        setBug(updatedBug);

        const fetchedVersion = updatedBug.version || 1;
        setBugVersion(fetchedVersion);
        bugVersionRef.current = fetchedVersion;

        setLinkedDuplicates(updatedBug.linkedDuplicates || []);
    };

    const loadOriginalBugs = useCallback(async (projectId) => {
        if (!projectId) {
            setMasterBugs([]);
            return;
        }

        try {
            const masterRes = await api.get(
                `/bugs?project=${projectId}&duplicateType=original`
            );

            const availableMasters = Array.isArray(masterRes.data)
                ? masterRes.data
                : [];

            setMasterBugs(
                availableMasters.filter(
                    (item) => item._id?.toString() !== bugId?.toString()
                )
            );
        } catch (err) {
            console.error("Failed to load original bugs:", err);
            setMasterBugs([]);
        }
    }, [bugId]);

    const fetchBugAndData = useCallback(async () => {
        if (!bugId) return;

        try {
            setLoading(true);
            setError("");

            setBug(null);
            setCurrentUser(null);
            setProjectMembers([]);
            setProjectAccessData(null);
            setComments([]);
            setLinkedDuplicates([]);
            setMasterBugs([]);
            setSelectedMasterBug("");
            setOnlineViewers([]);

            serverSnapshotRef.current = null;
            formValuesRef.current = null;
            dirtyBaseValuesRef.current = {};
            latestBugRef.current = null;

            selectedMasterBugSnapshotRef.current = "";
            selectedMasterBugDirtyRef.current = false;

            setSectionConflicts({
                details: false,
                diagnostics: false,
                attributes: false
            });

            setSectionConflictMessages({
                details: "",
                diagnostics: "",
                attributes: ""
            });

            const bugRes = await api.get(`/bugs/${bugId}`);
            const bugData = bugRes.data;

            setBug(bugData);

            const fetchedVersion = bugData.version || 1;
            setBugVersion(fetchedVersion);
            bugVersionRef.current = fetchedVersion;

            setLinkedDuplicates(bugData.linkedDuplicates || []);
            syncFormValuesFromBug(bugData);

            const projectId = getId(bugData.project);

            if (projectId) {
                await loadOriginalBugs(projectId);

                try {
                    const projectRes = await api.get(`/projects/${projectId}`);
                    const projectData =
                        projectRes.data.project || projectRes.data;

                    setProjectAccessData(projectData);
                    setProjectMembers(projectData.members || []);
                } catch (err) {
                    console.error("Failed to load project members:", err);
                    setProjectMembers([]);
                }
            } else {
                setMasterBugs([]);
                setProjectMembers([]);
            }

            try {
                const userRes = await api.get("/auth/me");
                setCurrentUser(userRes.data.user || userRes.data);
            } catch {
                try {
                    setCurrentUser(
                        JSON.parse(localStorage.getItem("user") || "null")
                    );
                } catch {
                    setCurrentUser(null);
                }
            }

            try {
                const commentsRes = await api.get(`/bugs/${bugId}/comments`);
                setComments((commentsRes.data || []).slice().reverse());
            } catch {
                setComments([]);
            }
        } catch (err) {
            console.error("Fetch bug error:", err);
            setBug(null);
            setError(
                err.response?.data?.message || "Failed to load bug details"
            );
        } finally {
            setLoading(false);
        }
    }, [bugId, getId, loadOriginalBugs, syncFormValuesFromBug]);

    useEffect(() => {
        fetchBugAndData();
    }, [fetchBugAndData]);

    const activeProjectId = getId(bug?.project);

    useEffect(() => {
        if (!activeProjectId) return;

        const joinProjectRoom = () => {
            socket.emit("join-project", activeProjectId, (response) => {
                if (response?.success) {
                    console.log("Joined project room:", response.room);
                } else {
                    console.error(
                        "Failed to join project room:",
                        response?.message
                    );
                }
            });
        };

        if (socket.connected) {
            joinProjectRoom();
        } else {
            socket.once("connect", joinProjectRoom);
        }

        return () => {
            socket.off("connect", joinProjectRoom);
        };
    }, [activeProjectId]);

    useEffect(() => {
        if (!activeProjectId) return;

        const handleProjectUpdated = async (payload) => {
            if (
                payload?.projectId?.toString() !==
                activeProjectId.toString()
            ) {
                return;
            }

            try {
                const response = await api.get(
                    `/projects/${activeProjectId}`
                );

                const projectData =
                    response.data.project || response.data;

                setProjectAccessData(projectData);
                setProjectMembers(projectData.members || []);
            } catch (err) {
                console.error("Failed to refresh project access:", err);
            }
        };

        socket.on("project-updated", handleProjectUpdated);

        return () => {
            socket.off("project-updated", handleProjectUpdated);
        };
    }, [activeProjectId]);

    useEffect(() => {
        const handleBugUpdated = (payload) => {
            if (!payload?.bug || !payload?.bugId) return;
            if (payload.bugId.toString() !== bugId?.toString()) return;

            const incomingBug = payload.bug;
            const incomingVersion = incomingBug.version || 1;

            if (incomingVersion < bugVersionRef.current) return;

            if (incomingVersion === bugVersionRef.current) {
                const previousBug = latestBugRef.current || {};

                const mergedActivityLog = Array.isArray(incomingBug.activityLog)
                    ? incomingBug.activityLog
                    : (previousBug.activityLog || []);

                latestBugRef.current = {
                    ...previousBug,
                    ...incomingBug,
                    activityLog: mergedActivityLog
                };

                setBug((previous) => {
                    if (!previous) {
                        return {
                            ...incomingBug,
                            activityLog: mergedActivityLog
                        };
                    }

                    return {
                        ...previous,
                        duplicateOf: incomingBug.duplicateOf,
                        isDuplicate: incomingBug.isDuplicate,
                        linkedDuplicates:
                            incomingBug.linkedDuplicates || [],
                        hasLinkedDuplicates:
                            incomingBug.hasLinkedDuplicates || false,
                        activityLog: mergedActivityLog
                    };
                });

                setLinkedDuplicates(incomingBug.linkedDuplicates || []);

                const incomingMasterId =
                    getIdValue(incomingBug.duplicateOf) || "";

                if (!selectedMasterBugDirtyRef.current) {
                    setSelectedMasterBug(incomingMasterId);
                    selectedMasterBugSnapshotRef.current =
                        incomingMasterId;
                }

                return;
            }

            const incomingValues = getBugFormValues(incomingBug);
            const currentValues =
                formValuesRef.current || incomingValues;
            const previousSnapshot =
                serverSnapshotRef.current || incomingValues;
            const dirtyBases = { ...dirtyBaseValuesRef.current };
            const mergedValues = { ...incomingValues };

            FORM_FIELDS.forEach((field) => {
                const isDirty =
                    Object.prototype.hasOwnProperty.call(dirtyBases, field) ||
                    !areFieldValuesEqual(
                        field,
                        currentValues[field],
                        previousSnapshot[field]
                    );

                if (
                    isDirty &&
                    !areFieldValuesEqual(
                        field,
                        currentValues[field],
                        incomingValues[field]
                    )
                ) {
                    if (!Object.prototype.hasOwnProperty.call(dirtyBases, field)) {
                        dirtyBases[field] = previousSnapshot[field];
                    }

                    mergedValues[field] = currentValues[field];
                } else {
                    delete dirtyBases[field];
                }
            });

            dirtyBaseValuesRef.current = dirtyBases;
            serverSnapshotRef.current = incomingValues;
            formValuesRef.current = mergedValues;
            applyFormValues(mergedValues);

            latestBugRef.current = incomingBug;
            setBug(incomingBug);
            setBugVersion(incomingVersion);
            bugVersionRef.current = incomingVersion;
            setLinkedDuplicates(incomingBug.linkedDuplicates || []);

            const incomingMasterId =
                getIdValue(incomingBug.duplicateOf) || "";

            if (!selectedMasterBugDirtyRef.current) {
                setSelectedMasterBug(incomingMasterId);
                selectedMasterBugSnapshotRef.current = incomingMasterId;
            }
        };

        socket.on("bug-updated", handleBugUpdated);

        return () => {
            socket.off("bug-updated", handleBugUpdated);
        };
    }, [bugId, applyFormValues]);

    useEffect(() => {
        if (!bugId) {
            setOnlineViewers([]);
            return;
        }

        let isActive = true;
        setOnlineViewers([]);

        const handleViewersUpdated = (payload) => {
            if (!isActive || !payload?.bugId) return;
            if (payload.bugId.toString() !== bugId.toString()) return;

            setOnlineViewers(
                Array.isArray(payload.viewers) ? payload.viewers : []
            );
        };

        const joinBugViewers = () => {
            if (!isActive) return;

            socket.emit("join-bug-viewers", bugId, (response) => {
                if (!isActive) return;

                if (response?.success) {
                    setOnlineViewers(
                        Array.isArray(response.viewers)
                            ? response.viewers
                            : []
                    );
                } else {
                    console.error(
                        "Failed to join bug viewers:",
                        response?.message
                    );
                }
            });
        };

        socket.on("bug-viewers-updated", handleViewersUpdated);
        socket.on("connect", joinBugViewers);

        if (socket.connected) joinBugViewers();

        return () => {
            isActive = false;
            socket.off("bug-viewers-updated", handleViewersUpdated);
            socket.off("connect", joinBugViewers);

            if (socket.connected) {
                socket.emit("leave-bug-viewers", bugId);
            }
        };
    }, [bugId]);

    useEffect(() => {
        const handleInvestigatorsUpdated = (payload) => {
            if (!payload?.bugId) return;
            if (payload.bugId.toString() !== bugId?.toString()) return;

            const investigators = Array.isArray(payload.investigators)
                ? payload.investigators
                : [];

            setBug((previous) => {
                if (!previous) return previous;

                const updatedBug = {
                    ...previous,
                    investigators
                };

                latestBugRef.current = {
                    ...(latestBugRef.current || previous),
                    investigators
                };

                return updatedBug;
            });
        };

        socket.on("bug-investigators-updated", handleInvestigatorsUpdated);

        return () => {
            socket.off("bug-investigators-updated", handleInvestigatorsUpdated);
        };
    }, [bugId]);

    useEffect(() => {
        const handleCommentCreated = (payload) => {
            if (!payload?.comment || !payload?.bugId) return;
            if (payload.bugId.toString() !== bugId?.toString()) return;

            const newComment = payload.comment;

            setComments((previous) => {
                const exists = previous.some(
                    (comment) =>
                        comment._id?.toString() === newComment._id?.toString()
                );

                return exists ? previous : [newComment, ...previous];
            });
        };

        const handleCommentDeleted = (payload) => {
            if (!payload?.commentId || !payload?.bugId) return;
            if (payload.bugId.toString() !== bugId?.toString()) return;

            setComments((previous) =>
                previous.filter(
                    (comment) =>
                        comment._id?.toString() !==
                        payload.commentId.toString()
                )
            );
        };

        socket.on("comment-created", handleCommentCreated);
        socket.on("comment-deleted", handleCommentDeleted);

        return () => {
            socket.off("comment-created", handleCommentCreated);
            socket.off("comment-deleted", handleCommentDeleted);
        };
    }, [bugId]);

    const currentUserId = currentUser?._id || currentUser?.id;
    const projectObj = projectAccessData || bug?.project;
    const ownerId = getId(projectObj?.owner);

    const isProjectOwner =
        ownerId &&
        currentUserId &&
        ownerId.toString() === currentUserId.toString();

    const isProjectAdmin =
        !isProjectOwner &&
        (projectObj?.roles || []).some((item) => {
            const roleUserId = getId(item.user);

            return (
                item.role === "admin" &&
                roleUserId?.toString() === currentUserId?.toString()
            );
        });

    const isProjectManager = isProjectOwner || isProjectAdmin;

    const creatorId = getId(bug?.createdBy);
    const isCreator =
        creatorId?.toString() === currentUserId?.toString();

    const isAssignee = (bug?.assignees || []).some((assignee) => {
        const assigneeId = getId(assignee);
        return assigneeId?.toString() === currentUserId?.toString();
    });

    const canEdit = isProjectManager || isCreator || isAssignee;
    const canDelete = isProjectManager || isCreator;
    const yourAccess = canDelete
        ? "Full Access"
        : isAssignee
            ? "Edit Access"
            : "Read Only";

    const canManageAssignees = isProjectManager || isCreator;

    const canLinkDuplicate = isProjectManager || isCreator;
    const canUnlinkDuplicate = isProjectManager || isCreator;

    const isProjectMember =
        Boolean(currentUserId) &&
        (
            isProjectOwner ||
            isProjectAdmin ||
            (projectObj?.members || []).some((member) => {
                const memberId = getId(member);
                return memberId?.toString() === currentUserId.toString();
            }) ||
            projectMembers.some((member) => {
                const memberId = getId(member);
                return memberId?.toString() === currentUserId.toString();
            })
        );

    const canUploadAttachment = isProjectMember;

    const isInvestigating = (bug?.investigators || []).some(
        (investigator) => {
            const investigatorId = getId(investigator);
            return (
                investigatorId?.toString() === currentUserId?.toString()
            );
        }
    );

    const canInvestigate =
        isProjectManager || isCreator || isAssignee;

    const masterBugId = getId(bug?.duplicateOf);
    const masterBugTitle =
        typeof bug?.duplicateOf === "object"
            ? bug.duplicateOf?.title
            : null;

    const canDeleteAttachment = (attachment) => {
        const uploaderId = getId(attachment?.uploadedBy);

        return (
            isProjectManager ||
            isCreator ||
            (
                uploaderId &&
                currentUserId &&
                uploaderId.toString() === currentUserId.toString()
            )
        );
    };

    const canDeleteComment = (comment) => {
        const authorId = getId(comment?.author);

        return (
            isProjectManager ||
            isCreator ||
            (
                authorId &&
                currentUserId &&
                authorId.toString() === currentUserId.toString()
            )
        );
    };

    const handleUploadAttachment = async (e) => {
        e.preventDefault();

        const file = attachmentInputRef.current?.files?.[0];

        if (!file) {
            toast.error("Please select an image to upload.");
            return;
        }

        if (!file.type.startsWith("image/")) {
            toast.error("Only image files are allowed.");
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            toast.error("Image size must be 5 MB or less.");
            return;
        }

        if (!canUploadAttachment || uploadingAttachment) return;

        try {
            setUploadingAttachment(true);
            setError("");
            setSuccess("");

            const formData = new FormData();
            formData.append("attachment", file);

            const res = await api.post(
                `/bugs/${bugId}/attachments`,
                formData
            );

            const updatedBug =
                res.data.bug || res.data.updatedBug || res.data;

            applyUpdatedBug(updatedBug);

            if (attachmentInputRef.current) {
                attachmentInputRef.current.value = "";
            }

            setSuccess("Image attachment uploaded successfully!");
        } catch (err) {
            console.error("Attachment upload error:", err);
            showActionError();
        } finally {
            setUploadingAttachment(false);
        }
    };

    const handleDeleteAttachment = (attachment) => {
        if (!attachment?._id || !canDeleteAttachment(attachment)) return;

        setConfirmation({
            title: "Delete Attachment?",
            message: `Are you sure you want to delete "${attachment.originalName || "this image"}"? This action cannot be undone.`,
            confirmText: "Delete Attachment",
            danger: true,
            onConfirm: async () => {
                setConfirmation(null);

                try {
                    setDeletingAttachmentId(attachment._id);
                    setError("");
                    setSuccess("");

                    const res = await api.delete(
                        `/bugs/${bugId}/attachments/${attachment._id}`,
                        {}
                    );

                    const updatedBug =
                        res.data.bug || res.data.updatedBug || res.data;

                    applyUpdatedBug(updatedBug);
                    setSuccess("Attachment deleted successfully!");
                } catch (err) {
                    console.error("Attachment delete error:", err);
                    showActionError();
                } finally {
                    setDeletingAttachmentId(null);
                }
            }
        });
    };

    const handleToggleInvestigation = async () => {
        if (
            (!canInvestigate && !isInvestigating) ||
            togglingInvestigation
        ) {
            return;
        }

        try {
            setTogglingInvestigation(true);
            setError("");
            setSuccess("");

            const res = await api.post(`/bugs/${bugId}/investigate`);

            applyRelationshipUpdate(res.data);

            setSuccess("Investigation status updated successfully!");
        } catch (err) {
            console.error("Toggle investigation error:", err);
            showActionError();
        } finally {
            setTogglingInvestigation(false);
        }
    };

    const handleAttributeChange = (field, value) => {
        if (!canEdit) return;

        const allowedFields = [
            "status",
            "priority",
            "severity",
            "dueDate"
        ];

        if (!allowedFields.includes(field)) return;

        const currentValues = formValuesRef.current || {};
        const snapshot = serverSnapshotRef.current || {};
        const wasDirty = Object.prototype.hasOwnProperty.call(
            dirtyBaseValuesRef.current,
            field
        );

        if (
            !wasDirty &&
            !areFieldValuesEqual(field, currentValues[field], snapshot[field])
        ) {
            dirtyBaseValuesRef.current[field] = snapshot[field];
        }

        if (areFieldValuesEqual(field, value, snapshot[field])) {
            delete dirtyBaseValuesRef.current[field];
        } else if (
            !Object.prototype.hasOwnProperty.call(
                dirtyBaseValuesRef.current,
                field
            )
        ) {
            dirtyBaseValuesRef.current[field] = snapshot[field];
        }

        formValuesRef.current = {
            ...currentValues,
            [field]: value
        };

        if (field === "status") setStatus(value);
        if (field === "priority") setPriority(value);
        if (field === "severity") setSeverity(value);
        if (field === "dueDate") setDueDate(value);
    };

    const handleAssigneeToggle = (userId) => {
        if (!canManageAssignees || !userId) return;

        const userIdStr = userId.toString();
        const currentAssignees =
            formValuesRef.current?.selectedAssignees ||
            selectedAssignees;

        const currentIds = currentAssignees.map((id) => id.toString());

        let nextAssignees;

        if (currentIds.includes(userIdStr)) {
            nextAssignees = currentAssignees.filter(
                (id) => id.toString() !== userIdStr
            );
        } else {
            nextAssignees = [...currentAssignees, userId];
        }

        const snapshot = serverSnapshotRef.current || {};

        if (
            areFieldValuesEqual(
                "selectedAssignees",
                nextAssignees,
                snapshot.selectedAssignees
            )
        ) {
            delete dirtyBaseValuesRef.current.selectedAssignees;
        } else if (
            !Object.prototype.hasOwnProperty.call(
                dirtyBaseValuesRef.current,
                "selectedAssignees"
            )
        ) {
            dirtyBaseValuesRef.current.selectedAssignees =
                snapshot.selectedAssignees || [];
        }

        formValuesRef.current = {
            ...(formValuesRef.current || {}),
            selectedAssignees: nextAssignees
        };

        setSelectedAssignees(nextAssignees);
    };

    const handleUnassignMe = () => {
        if (!currentUserId || !isAssignee) return;

        const currentAssignees =
            formValuesRef.current?.selectedAssignees ||
            selectedAssignees;

        const nextAssignees = currentAssignees.filter(
            (id) => id.toString() !== currentUserId.toString()
        );

        const snapshot = serverSnapshotRef.current || {};

        if (
            areFieldValuesEqual(
                "selectedAssignees",
                nextAssignees,
                snapshot.selectedAssignees
            )
        ) {
            delete dirtyBaseValuesRef.current.selectedAssignees;
        } else if (
            !Object.prototype.hasOwnProperty.call(
                dirtyBaseValuesRef.current,
                "selectedAssignees"
            )
        ) {
            dirtyBaseValuesRef.current.selectedAssignees =
                snapshot.selectedAssignees || [];
        }

        formValuesRef.current = {
            ...(formValuesRef.current || {}),
            selectedAssignees: nextAssignees
        };

        setSelectedAssignees(nextAssignees);
        setError("");
    };

    const handleAnalyzeStackTrace = async () => {
        if (!rawStackInput.trim()) {
            toast.error("Please enter a stack trace before analyzing.");
            return;
        }

        try {
            setAnalyzingStack(true);
            setError("");

            const projectIdVal = getId(bug.project);

            const res = await api.post("/bugs/analyze-stack", {
                stackTrace: rawStackInput.trim(),
                projectId: projectIdVal,
                currentBugId: bugId
            });

            setStackAnalysisResult(res.data);
        } catch (err) {
            console.error("Stack analysis error:", err);
            showActionError();
        } finally {
            setAnalyzingStack(false);
        }
    };

    const handleMasterBugChange = (value) => {
        setSelectedMasterBug(value);

        selectedMasterBugDirtyRef.current =
            value !== selectedMasterBugSnapshotRef.current;
    };

    const handleLinkDuplicate = async () => {
        if (
            !canLinkDuplicate ||
            bug?.isDuplicate ||
            !selectedMasterBug ||
            duplicateActionLoading
        ) {
            return;
        }

        if (selectedMasterBug.toString() === bugId.toString()) {
            toast.error("A bug cannot be marked as a duplicate of itself.");
            return;
        }

        const selectedTarget = masterBugs.find(
            (item) =>
                item._id?.toString() === selectedMasterBug.toString()
        );

        if (!selectedTarget || selectedTarget.isDuplicate) {
            toast.error("Please select a valid original bug.");
            return;
        }

        try {
            setDuplicateActionLoading(true);
            setError("");
            setSuccess("");

            const res = await api.patch(`/bugs/${bugId}`, {
                duplicateOf: selectedMasterBug,
                baseValues: {
                    duplicateOf: selectedMasterBugSnapshotRef.current || null,
                    status: serverSnapshotRef.current?.status
                }
            });

            applyRelationshipUpdate(res.data);

            const savedMasterId = getIdValue(res.data.duplicateOf) || "";
            setSelectedMasterBug(savedMasterId);
            selectedMasterBugSnapshotRef.current = savedMasterId;
            selectedMasterBugDirtyRef.current = false;

            setSuccess("Duplicate relationship saved successfully!");
        } catch (err) {
            console.error("Link duplicate error:", err);

            if (
                err.response?.status === 409 &&
                err.response?.data?.latestBug
            ) {
                applyRelationshipUpdate(err.response.data.latestBug);
            }

            showActionError();
        } finally {
            setDuplicateActionLoading(false);
        }
    };

    const handleUnlinkDuplicate = () => {
        if (
            !bug?.isDuplicate ||
            !masterBugId ||
            !canUnlinkDuplicate ||
            duplicateActionLoading
        ) {
            return;
        }

        setConfirmation({
            title: "Unlink Duplicate?",
            message:
                "Are you sure you want to unlink this bug from its master bug?",
            confirmText: "Unlink Bug",
            danger: true,
            onConfirm: async () => {
                setConfirmation(null);

                try {
                    setDuplicateActionLoading(true);
                    setError("");
                    setSuccess("");

                    const res = await api.patch(`/bugs/${bugId}`, {
                        duplicateOf: null,
                        baseValues: {
                            duplicateOf: masterBugId
                        }
                    });

                    applyRelationshipUpdate(res.data);

                    const projectId = getId(bug?.project);
                    await loadOriginalBugs(projectId);

                    setSuccess("Bug successfully unlinked from its master.");
                } catch (err) {
                    console.error("Unlink duplicate error:", err);

                    if (
                        err.response?.status === 409 &&
                        err.response?.data?.latestBug
                    ) {
                        applyRelationshipUpdate(err.response.data.latestBug);
                    }

                    showActionError();
                } finally {
                    setDuplicateActionLoading(false);
                }
            }
        });
    };

    const handleFieldChange = (field, value) => {
        if (!canEdit || !FORM_FIELDS.includes(field)) return;

        const setters = {
            title: setTitle,
            description: setDescription,
            reproductionSteps: setReproductionSteps,
            expectedBehavior: setExpectedBehavior,
            actualBehavior: setActualBehavior,
            environment: setEnvironment,
            errorLogs: setErrorLogs,
            investigationNotes: setInvestigationNotes,
            resolutionNotes: setResolutionNotes
        };

        const setter = setters[field];

        if (!setter) return;

        const currentValues = formValuesRef.current || {};
        const snapshot = serverSnapshotRef.current || {};

        if (areFieldValuesEqual(field, value, snapshot[field])) {
            delete dirtyBaseValuesRef.current[field];
        } else if (
            !Object.prototype.hasOwnProperty.call(
                dirtyBaseValuesRef.current,
                field
            )
        ) {
            dirtyBaseValuesRef.current[field] = snapshot[field];
        }

        formValuesRef.current = {
            ...currentValues,
            [field]: value
        };

        setter(value);
    };
    const handleSaveSection = async (section, e) => {
        if (e?.preventDefault) e.preventDefault();

        if (!canEdit || updating) return;

        const sectionFields = SECTION_FIELDS[section];

        if (!sectionFields) return;

        const currentValues = formValuesRef.current || {};
        const snapshot = serverSnapshotRef.current || {};

        const normalizedValues = {};

        FORM_FIELDS.forEach((field) => {
            normalizedValues[field] = normalizeFieldValue(
                field,
                currentValues[field]
            );
        });

        const dirtyFields = sectionFields.filter((field) =>
            !areFieldValuesEqual(
                field,
                normalizedValues[field],
                snapshot[field]
            )
        );

        if (dirtyFields.length === 0) {
            setSectionConflicts((previous) => ({
                ...previous,
                [section]: false
            }));

            setSectionConflictMessages((previous) => ({
                ...previous,
                [section]: ""
            }));

            setError("");
            toast.info("There are no unsaved changes in this section.");
            return;
        }

        const updateData = {
            baseValues: {}
        };

        dirtyFields.forEach((field) => {
            const payloadField = FIELD_TO_PAYLOAD[field];

            updateData[payloadField] = normalizedValues[field];

            const baseline = Object.prototype.hasOwnProperty.call(
                dirtyBaseValuesRef.current,
                field
            )
                ? dirtyBaseValuesRef.current[field]
                : snapshot[field];

            updateData.baseValues[payloadField] =
                field === "selectedAssignees"
                    ? (baseline || []).filter(Boolean)
                    : baseline ?? (field === "dueDate" ? null : "");
        });

        try {
            setUpdating(true);
            setSavingSection(section);
            setError("");
            setSuccess("");

            const res = await api.patch(`/bugs/${bugId}`, updateData);

            const savedBug = res.data;
            const savedValues = getBugFormValues(savedBug);
            const latestLocalValues = formValuesRef.current || normalizedValues;

            const mergedValues = { ...savedValues };
            const nextDirtyBases = {};

            FORM_FIELDS.forEach((field) => {
                const localValue = dirtyFields.includes(field)
                    ? normalizedValues[field]
                    : latestLocalValues[field];

                if (
                    !areFieldValuesEqual(
                        field,
                        localValue,
                        savedValues[field]
                    )
                ) {
                    mergedValues[field] = localValue;
                    nextDirtyBases[field] = savedValues[field];
                }
            });

            dirtyBaseValuesRef.current = nextDirtyBases;
            serverSnapshotRef.current = savedValues;
            formValuesRef.current = mergedValues;
            applyFormValues(mergedValues);

            latestBugRef.current = savedBug;
            setBug(savedBug);

            const savedVersion = savedBug.version || 1;
            setBugVersion(savedVersion);
            bugVersionRef.current = savedVersion;

            setLinkedDuplicates(savedBug.linkedDuplicates || []);

            setSectionConflicts((previous) => ({
                ...previous,
                [section]: false
            }));

            setSectionConflictMessages((previous) => ({
                ...previous,
                [section]: ""
            }));

            setSuccess(
                section === "details"
                    ? "Bug details saved successfully!"
                    : section === "diagnostics"
                        ? "Technical diagnostics saved successfully!"
                        : "Bug attributes saved successfully!"
            );
        } catch (err) {
            if (err.response?.status === 409) {
                const latestBug = err.response?.data?.latestBug;

                if (latestBug) {
                    latestBugRef.current = latestBug;

                    const latestValues = getBugFormValues(latestBug);
                    const localValues = formValuesRef.current || normalizedValues;
                    const previousSnapshot =
                        serverSnapshotRef.current || snapshot;

                    const mergedValues = { ...latestValues };
                    const nextDirtyBases = {
                        ...dirtyBaseValuesRef.current
                    };

                    FORM_FIELDS.forEach((field) => {
                        const isDirty =
                            Object.prototype.hasOwnProperty.call(
                                nextDirtyBases,
                                field
                            ) ||
                            !areFieldValuesEqual(
                                field,
                                localValues[field],
                                previousSnapshot[field]
                            );

                        if (
                            isDirty &&
                            !areFieldValuesEqual(
                                field,
                                localValues[field],
                                latestValues[field]
                            )
                        ) {
                            if (
                                !Object.prototype.hasOwnProperty.call(
                                    nextDirtyBases,
                                    field
                                )
                            ) {
                                nextDirtyBases[field] =
                                    previousSnapshot[field];
                            }

                            mergedValues[field] = localValues[field];
                        } else {
                            delete nextDirtyBases[field];
                        }
                    });

                    dirtyBaseValuesRef.current = nextDirtyBases;
                    serverSnapshotRef.current = latestValues;
                    formValuesRef.current = mergedValues;
                    applyFormValues(mergedValues);

                    setBug(latestBug);

                    const latestVersion = latestBug.version || 1;
                    setBugVersion(latestVersion);
                    bugVersionRef.current = latestVersion;

                    setLinkedDuplicates(
                        latestBug.linkedDuplicates || []
                    );
                }

                setSectionConflicts((previous) => ({
                    ...previous,
                    [section]: true
                }));

                setSectionConflictMessages((previous) => ({
                    ...previous,
                    [section]:
                        err.response?.data?.message ||
                        "Some fields in this section changed on the server. Your unsaved edits are preserved."
                }));

                setError("");
                setSuccess("");
            } else {
                showActionError();
            }
        } finally {
            setUpdating(false);
            setSavingSection(null);
        }
    };

    const handleKeepSectionChanges = (section) => {
        const latestValues = serverSnapshotRef.current;

        if (!latestValues || updating) return;

        const currentValues = formValuesRef.current || {};
        const sectionFields = SECTION_FIELDS[section];

        if (!sectionFields) return;

        sectionFields.forEach((field) => {
            if (
                !areFieldValuesEqual(
                    field,
                    currentValues[field],
                    latestValues[field]
                )
            ) {
                dirtyBaseValuesRef.current[field] = latestValues[field];
            } else {
                delete dirtyBaseValuesRef.current[field];
            }
        });

        setSectionConflicts((previous) => ({
            ...previous,
            [section]: false
        }));

        setSectionConflictMessages((previous) => ({
            ...previous,
            [section]: ""
        }));

        setError("");
        handleSaveSection(section);
    };

    const handleDiscardSectionChanges = (section) => {
        const latestValues = serverSnapshotRef.current;

        if (!latestValues || updating) return;

        const sectionFields = SECTION_FIELDS[section];

        if (!sectionFields) return;

        setConfirmation({
            title: "Discard Changes?",
            message:
                "Discard unsaved changes in this section and load the latest server values?",
            confirmText: "Discard Changes",
            danger: true,
            onConfirm: () => {
                setConfirmation(null);

                const currentValues = formValuesRef.current || {};
                const mergedValues = { ...currentValues };

                sectionFields.forEach((field) => {
                    mergedValues[field] = latestValues[field];
                    delete dirtyBaseValuesRef.current[field];
                });

                formValuesRef.current = mergedValues;
                applyFormValues(mergedValues);

                setSectionConflicts((previous) => ({
                    ...previous,
                    [section]: false
                }));

                setSectionConflictMessages((previous) => ({
                    ...previous,
                    [section]: ""
                }));

                setError("");
                setSuccess(
                    "Latest server values loaded for this section."
                );
            }
        });
    };

    const handleKeepDetailsChanges = () =>
        handleKeepSectionChanges("details");

    const handleDiscardDetailsChanges = () =>
        handleDiscardSectionChanges("details");

    const handleKeepDiagnosticsChanges = () =>
        handleKeepSectionChanges("diagnostics");

    const handleDiscardDiagnosticsChanges = () =>
        handleDiscardSectionChanges("diagnostics");

    const handleKeepAttributeChanges = () =>
        handleKeepSectionChanges("attributes");

    const handleDiscardAttributeChanges = () =>
        handleDiscardSectionChanges("attributes");

    const handleDeleteBug = () => {
        if (!canDelete) return;

        setConfirmation({
            title: "Delete Bug?",
            message:
                "This will permanently delete the bug along with its attachments and comments. This action cannot be undone.",
            confirmText: "Delete Bug",
            danger: true,
            onConfirm: async () => {
                setConfirmation(null);

                try {
                    setDeleting(true);
                    setError("");

                    const projectId = getId(bug.project);

                    await api.delete(`/bugs/${bugId}`);
                    toast.success("Bug deleted successfully!");
                    navigate(`/projects/${projectId}/bugs`);
                } catch (err) {
                    console.error("Delete bug error:", err);
                    showActionError();
                    setDeleting(false);
                }
            }
        });
    };

    const handleAddComment = async (e) => {
        e.preventDefault();

        if (!commentMessage.trim()) {
            toast.error("Please enter a comment before posting.");
            return;
        }

        try {
            setPostingComment(true);
            setError("");

            const res = await api.post(`/bugs/${bugId}/comments`, {
                message: commentMessage.trim()
            });

            const newComment = res.data.comment || res.data;

            setComments((previous) => {
                const exists = previous.some(
                    (comment) =>
                        comment._id?.toString() === newComment._id?.toString()
                );

                return exists ? previous : [newComment, ...previous];
            });

            setCommentMessage("");
            toast.success("Comment added successfully!");
        } catch (err) {
            console.error("Add comment error:", err);
            showActionError();
        } finally {
            setPostingComment(false);
        }
    };

    const handleDeleteComment = (comment) => {
        if (!comment?._id || !canDeleteComment(comment)) return;

        setConfirmation({
            title: "Delete Comment?",
            message:
                "Are you sure you want to delete this comment? This action cannot be undone.",
            confirmText: "Delete Comment",
            danger: true,
            onConfirm: async () => {
                setConfirmation(null);

                try {
                    setDeletingCommentId(comment._id);
                    setError("");
                    setSuccess("");

                    await api.delete(`/comments/${comment._id}`);

                    setComments((previous) =>
                        previous.filter(
                            (item) =>
                                item._id?.toString() !==
                                comment._id.toString()
                        )
                    );

                    setSuccess("Comment deleted successfully!");
                } catch (err) {
                    console.error("Delete comment error:", err);
                    showActionError();
                } finally {
                    setDeletingCommentId(null);
                }
            }
        });
    };
    if (loading) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-[#050505] text-[#A3A3A3]">
                <div className="flex items-center gap-3">
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#262626] border-t-[#E5E5E5]" />
                    <span className="text-sm">
                        Loading debugging workspace...
                    </span>
                </div>
            </main>
        );
    }

    if (error && !bug) {
        return (
            <main className="flex min-h-screen flex-col items-center justify-center bg-[#050505] px-6 text-[#F5F5F5]">
                <div className="flex h-16 w-16 items-center justify-center rounded-xl border border-[#262626] bg-[#171717]">
                    <LuCircleAlert className="h-8 w-8 text-[#A3A3A3]" />
                </div>

                <h2 className="mt-5 text-xl font-semibold text-[#F5F5F5]">
                    Unable to load bug
                </h2>

                <p className="mt-2 max-w-md text-center text-sm leading-6 text-[#888888]">
                    We couldn't retrieve this bug's details. It may have been
                    removed or a temporary issue occurred.
                </p>

                <div className="mt-6 flex items-center gap-3">
                    <button
                        type="button"
                        onClick={() => navigate("/dashboard")}
                        className="rounded-md border border-[#303030] bg-[#171717] px-4 py-2.5 text-sm font-medium text-[#E5E5E5] transition hover:bg-[#222222]"
                    >
                        Back to Dashboard
                    </button>

                    <button
                        type="button"
                        onClick={fetchBugAndData}
                        className="rounded-md bg-[#E5E5E5] px-4 py-2.5 text-sm font-medium text-[#050505] transition hover:bg-[#D4D4D4]"
                    >
                        Try Again
                    </button>
                </div>
            </main>
        );
    }

    if (!bug) return null;

    const projectIdVal = getId(bug.project);
    const attachments = bug.attachments || [];

    const reporterName =
        typeof bug.createdBy === "object"
            ? bug.createdBy?.name ||
            bug.createdBy?.username ||
            bug.createdBy?.email ||
            "Unknown"
            : "Unknown";

    const formattedStatus = (bug.status || "open")
        .replace(/[-_]/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase());

    const summaryItems = [
        {
            label: "Bug ID",
            value: `BUG-${bug._id.slice(-6).toUpperCase()}`,
            description: "Unique bug identifier",
            icon: LuFileDigit,
            isBugId: true
        },
        {
            label: "Reported By",
            value: reporterName,
            description: "Original bug reporter",
            icon: LuUserPen
        },
        {
            label: "Status",
            value: formattedStatus,
            description: "Current bug status",
            icon: LuActivity
        },
        {
            label: "Bug Type",
            value: bug.isDuplicate ? "Duplicate" : "Original",
            description: bug.isDuplicate
                ? "Linked to an original bug"
                : "Original bug report",
            icon: LuGitBranch
        },
        {
            label: "Assignees",
            value: (bug.assignees || []).length.toString(),
            description: "Developers assigned",
            icon: LuUsers
        },
        {
            label: "Access",
            value: yourAccess,
            description: "Your current permission level",
            icon: LuUserRoundCheck
        }
    ];

    const bugFormProps = {
        title,
        description,
        reproductionSteps,
        expectedBehavior,
        actualBehavior,
        environment,
        errorLogs,
        investigationNotes,
        resolutionNotes,
        canEdit,
        saveInProgress: updating,
        savingDetails: savingSection === "details",
        savingDiagnostics: savingSection === "diagnostics",
        detailsConflict: sectionConflicts.details,
        diagnosticsConflict: sectionConflicts.diagnostics,
        detailsConflictMessage: sectionConflictMessages.details,
        diagnosticsConflictMessage: sectionConflictMessages.diagnostics,
        onKeepDetailsChanges: handleKeepDetailsChanges,
        onDiscardDetailsChanges: handleDiscardDetailsChanges,
        onKeepDiagnosticsChanges: handleKeepDiagnosticsChanges,
        onDiscardDiagnosticsChanges: handleDiscardDiagnosticsChanges,
        onFieldChange: handleFieldChange,
        onSaveDetails: (e) => handleSaveSection("details", e),
        onSaveDiagnostics: (e) => handleSaveSection("diagnostics", e)
    };

    return (
        <main className="min-h-screen w-full min-w-0 overflow-x-hidden bg-[#050505] text-[#D4D4D4]">
            <section className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
                <BugHeader
                    bug={bug}
                    projectId={projectIdVal}
                    canDelete={canDelete}
                    deleting={deleting}
                    onDelete={handleDeleteBug}
                    conflictError={false}
                    masterBugId={masterBugId}
                    masterBugTitle={masterBugTitle}
                />

                <section aria-label="Bug overview">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                        {summaryItems.map((item) => {
                            const Icon = item.icon;

                            return (
                                <div
                                    key={item.label}
                                    className="group min-w-0 rounded-lg border border-[#262626] bg-[#0B0B0B] px-3.5 py-2.5 transition-colors duration-200 hover:border-[#404040] hover:bg-[#0D0D0D]"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <p className="text-sm font-medium text-[#A3A3A3]">
                                            {item.label}
                                        </p>

                                        <Icon className="h-5 w-5 shrink-0 text-[#737373]" />
                                    </div>

                                    <div className="mt-3 flex min-h-[30px] min-w-0 items-center gap-2">
                                        <p
                                            className="min-w-0 break-words text-xl font-semibold tracking-tight text-[#F5F5F5]"
                                            title={item.value}
                                        >
                                            {item.value}
                                        </p>
                                    </div>

                                    <p className="mt-2 text-xs leading-relaxed text-[#707070]">
                                        {item.description}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </section>

                <BugCollaboration
                    onlineViewers={onlineViewers}
                    bug={bug}
                    canInvestigate={canInvestigate}
                    isInvestigating={isInvestigating}
                    onToggleInvestigation={handleToggleInvestigation}
                />

                <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(300px,1fr)]">
                    <div className="flex min-w-0 flex-col gap-5">
                        <BugForm
                            mode="details"
                            {...bugFormProps}
                        />

                        <BugDuplicates
                            bug={bug}
                            masterBugs={masterBugs}
                            linkedDuplicates={linkedDuplicates}
                            selectedMasterBug={selectedMasterBug}
                            canLinkDuplicate={canLinkDuplicate}
                            canUnlinkDuplicate={canUnlinkDuplicate}
                            duplicateActionLoading={duplicateActionLoading}
                            onMasterBugChange={handleMasterBugChange}
                            onLinkDuplicate={handleLinkDuplicate}
                            onUnlinkDuplicate={handleUnlinkDuplicate}
                        />
                    </div>

                    <div className="flex min-w-0">
                        <BugAttributes
                            status={status}
                            priority={priority}
                            severity={severity}
                            dueDate={dueDate}
                            assignees={selectedAssignees}
                            projectMembers={projectMembers}
                            currentUser={currentUser}
                            canEdit={canEdit}
                            canManageAssignees={canManageAssignees}
                            statusDisabled={bug.isDuplicate}
                            saveInProgress={updating}
                            savingAttributes={savingSection === "attributes"}
                            attributesConflict={sectionConflicts.attributes}
                            attributesConflictMessage={sectionConflictMessages.attributes}
                            onKeepAttributeChanges={handleKeepAttributeChanges}
                            onDiscardAttributeChanges={handleDiscardAttributeChanges}
                            onSaveAttributes={(e) => handleSaveSection("attributes", e)}
                            onAttributeChange={handleAttributeChange}
                            onAssigneeToggle={handleAssigneeToggle}
                            onUnassignMe={
                                isAssignee &&
                                    !isProjectManager &&
                                    !isCreator
                                    ? handleUnassignMe
                                    : null
                            }
                        />
                    </div>
                </div>

                <section className="w-full min-w-0">
                    <BugForm
                        mode="diagnostics"
                        {...bugFormProps}
                    />
                </section>

                <section className="w-full min-w-0">
                    <StackTraceAnalyzer
                        stackTrace={rawStackInput}
                        analysisResult={stackAnalysisResult}
                        analyzing={analyzingStack}
                        onStackTraceChange={(value) => {
                            setRawStackInput(value);
                            setError("");
                        }}
                        onAnalyze={handleAnalyzeStackTrace}
                    />
                </section>

                <section className="w-full min-w-0">
                    <BugAttachments
                        attachments={attachments}
                        inputRef={attachmentInputRef}
                        canEdit={canUploadAttachment}
                        canDeleteAttachment={canDeleteAttachment}
                        uploading={uploadingAttachment}
                        deletingAttachmentId={deletingAttachmentId}
                        onUpload={handleUploadAttachment}
                        onDelete={handleDeleteAttachment}
                    />
                </section>

                <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
                    <div className="min-w-0">
                        <BugActivity
                            mode="activity"
                            activityLog={bug.activityLog || []}
                        />
                    </div>

                    <div className="min-w-0">
                        <BugActivity
                            mode="discussion"
                            comments={comments}
                            currentUser={currentUser}
                            commentMessage={commentMessage}
                            postingComment={postingComment}
                            deletingCommentId={deletingCommentId}
                            canAddComment={true}
                            canDeleteComment={canDeleteComment}
                            onCommentChange={(value) => {
                                setCommentMessage(value);
                                setError("");
                            }}
                            onAddComment={handleAddComment}
                            onDeleteComment={handleDeleteComment}
                        />
                    </div>
                </div>
            </section>

            <ConfirmationModal
                confirmation={confirmation}
                onClose={() => setConfirmation(null)}
            />
        </main>
    );
}

export default BugWorkspace;