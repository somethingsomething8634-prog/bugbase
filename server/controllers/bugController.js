const mongoose = require("mongoose");
const Bug = require("../models/Bug");
const Project = require("../models/Project");
const User = require("../models/User");
const Comment = require("../models/Comment");
const cloudinary = require("../config/cloudinary");
const { findSimilarBugs } = require("../utils/similarity");

const {
    createNotifications
} = require("../utils/notificationService");

const VALID_STATUSES = [
    "open",
    "investigating",
    "in-progress",
    "fixed",
    "verifying",
    "resolved"
];

const VALID_PRIORITIES = ["low", "medium", "high", "urgent"];
const VALID_SEVERITIES = ["low", "medium", "high", "critical"];

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const toIdString = (value) => {
    if (!value) return "";
    return (value._id || value).toString();
};

const sendBugNotifications = async (req, data) => {
    try {
        await createNotifications({
            ...data,
            io: req.app.get("io")
        });
    } catch (error) {
        console.error("Bug notification error:", error);
    }
};

const isProjectOwner = (project, userId) =>
    toIdString(project?.owner) === toIdString(userId);

const isProjectAdmin = (project, userId) => {
    if (isProjectOwner(project, userId)) return false;

    return (
        Array.isArray(project?.roles) &&
        project.roles.some(
            (item) =>
                toIdString(item.user) === toIdString(userId) &&
                item.role === "admin"
        )
    );
};

const canManageProject = (project, userId) =>
    isProjectOwner(project, userId) ||
    isProjectAdmin(project, userId);

const isProjectMember = (project, userId) =>
    isProjectOwner(project, userId) ||
    isProjectAdmin(project, userId) ||
    (
        Array.isArray(project?.members) &&
        project.members.some(
            (member) => toIdString(member) === toIdString(userId)
        )
    );

const canEditBug = (bug, project, userId) => {
    const currentUserId = toIdString(userId);

    return (
        canManageProject(project, userId) ||
        toIdString(bug.createdBy) === currentUserId ||
        (
            Array.isArray(bug.assignees) &&
            bug.assignees.some(
                (assignee) => toIdString(assignee) === currentUserId
            )
        )
    );
};

const canDeleteBug = (bug, project, userId) =>
    canManageProject(project, userId) ||
    toIdString(bug.createdBy) === toIdString(userId);

const canManageAssignees = (bug, project, userId) =>
    canManageProject(project, userId) ||
    toIdString(bug.createdBy) === toIdString(userId);

const canUnlinkDuplicate = (bug, project, userId) =>
    canManageProject(project, userId) ||
    toIdString(bug.createdBy) === toIdString(userId);

const parseAssignees = (value) => {
    if (value === undefined || value === null || value === "") {
        return [];
    }

    let parsedValue = value;

    if (typeof value === "string") {
        try {
            parsedValue = JSON.parse(value);
        } catch {
            parsedValue = [value];
        }
    }

    if (!Array.isArray(parsedValue)) {
        parsedValue = [parsedValue];
    }

    return parsedValue.filter(
        (item) =>
            item !== null &&
            item !== undefined &&
            String(item).trim() !== ""
    );
};

const buildFieldBaselineClause = (field, expectedValue) => {
    if (field === "selectedAssignees" || field === "assignees") {
        const ids = parseAssignees(expectedValue).map((id) =>
            new mongoose.Types.ObjectId(id)
        );

        return {
            $expr: {
                $setEquals: [
                    { $ifNull: ["$assignees", []] },
                    ids
                ]
            }
        };
    }

    if (field === "duplicateOf") {
        if (!expectedValue) {
            return {
                $or: [
                    { duplicateOf: null },
                    { duplicateOf: { $exists: false } }
                ]
            };
        }

        if (!isValidId(expectedValue)) {
            throw new Error("Invalid duplicateOf baseline");
        }

        return {
            duplicateOf: new mongoose.Types.ObjectId(expectedValue)
        };
    }

    if (field === "dueDate") {
        if (!expectedValue) {
            return {
                $or: [
                    { dueDate: null },
                    { dueDate: { $exists: false } }
                ]
            };
        }

        const expectedDate = new Date(expectedValue);

        if (Number.isNaN(expectedDate.getTime())) {
            throw new Error("Invalid dueDate baseline");
        }

        return { dueDate: expectedDate };
    }

    if (typeof expectedValue === "string" && expectedValue === "") {
        return {
            $or: [
                { [field]: "" },
                { [field]: null },
                { [field]: { $exists: false } }
            ]
        };
    }

    return { [field]: expectedValue };
};

const formatActivityValue = (value) => {
    if (value === null || value === undefined || value === "") {
        return "None";
    }

    return String(value)
        .split("-")
        .map((part) =>
            part.charAt(0).toUpperCase() + part.slice(1)
        )
        .join(" ");
};

const formatActivityDate = (value) => {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

const formatPersonName = (value) => {
    if (!value || typeof value !== "string") {
        return "Unknown user";
    }

    return value.replace(
        /(^|[\s'-])([a-z])/g,
        (_, separator, character) =>
            `${separator}${character.toUpperCase()}`
    );
};

const getAssigneeDisplayName = (user) =>
    formatPersonName(
        user?.name ||
        user?.username ||
        user?.email ||
        "Unknown user"
    );

const getAssigneeNames = async (ids) => {
    if (!ids.length) return [];

    const users = await User.find({
        _id: { $in: ids }
    }).select("name username email");

    const userMap = new Map(
        users.map((user) => [
            toIdString(user._id),
            getAssigneeDisplayName(user)
        ])
    );

    return ids.map(
        (id) => userMap.get(toIdString(id)) || "Unknown user"
    );
};

const joinNames = (names) => {
    if (names.length === 0) return "";
    if (names.length === 1) return names[0];
    if (names.length === 2) return `${names[0]} and ${names[1]}`;

    return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
};

const uploadToCloudinary = (file) =>
    new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: "bugbase/bug-attachments",
                resource_type: "image"
            },
            (error, result) => {
                if (error) return reject(error);
                resolve(result);
            }
        );

        uploadStream.end(file.buffer);
    });

const deleteFromCloudinary = (publicId) =>
    cloudinary.uploader.destroy(publicId, {
        resource_type: "image"
    });

const getOriginalBug = async (targetId, projectId, bugIdToAvoid = null) => {
    if (
        bugIdToAvoid &&
        toIdString(targetId) === toIdString(bugIdToAvoid)
    ) {
        return { error: "circular" };
    }

    const targetBug = await Bug.findById(targetId)
        .select("_id project isDuplicate duplicateOf status title");

    if (
        !targetBug ||
        toIdString(targetBug.project) !== toIdString(projectId)
    ) {
        return { error: "invalid" };
    }

    if (targetBug.isDuplicate || targetBug.duplicateOf) {
        return { error: "not-original" };
    }

    return { bug: targetBug };
};

const getPopulatedBug = (id) =>
    Bug.findById(id)
        .populate("createdBy", "name email")
        .populate("assignees", "name email")
        .populate("investigators", "name email")
        .populate("project", "name members roles owner createdBy")
        .populate("duplicateOf", "title status priority")
        .populate("attachments.uploadedBy", "name email")
        .populate("titleUpdatedBy", "name email")
        .populate("descriptionUpdatedBy", "name email")
        .populate("reproductionStepsUpdatedBy", "name email")
        .populate("expectedBehaviorUpdatedBy", "name email")
        .populate("actualBehaviorUpdatedBy", "name email")
        .populate("environmentUpdatedBy", "name email")
        .populate("errorLogsUpdatedBy", "name email")
        .populate("investigationNotesUpdatedBy", "name email")
        .populate("resolutionNotesUpdatedBy", "name email")
        .populate("activityLog.user", "name email")
        .populate("activityLog.relatedBug", "title");

const getBugWithRelations = async (bugId) => {
    const bug = await getPopulatedBug(bugId);

    if (!bug) return null;

    const linkedDuplicates = await Bug.find({
        duplicateOf: bug._id,
        project: bug.project?._id || bug.project
    })
        .select(
            "title status priority severity createdAt createdBy version isDuplicate duplicateOf"
        )
        .populate("createdBy", "name email")
        .populate("duplicateOf", "title status");

    const bugObj = bug.toObject();
    bugObj.linkedDuplicates = linkedDuplicates;
    bugObj.hasLinkedDuplicates = linkedDuplicates.length > 0;

    return bugObj;
};

const emitBugUpdated = async (req, bugId, projectId) => {
    const io = req.app.get("io");

    if (!io) return;

    const bug = await getBugWithRelations(bugId);

    if (!bug) return;

    io.to(`project:${toIdString(projectId)}`).emit(
        "bug-updated",
        {
            bugId: toIdString(bugId),
            projectId: toIdString(projectId),
            bug
        }
    );
};

const checkDuplicateBugs = async (req, res) => {
    try {
        const { title, description, projectId } = req.body;

        if (!isValidId(projectId)) {
            return res.status(400).json({
                message: "Valid project ID is required"
            });
        }

        if (
            typeof title !== "string" ||
            typeof description !== "string" ||
            !title.trim()
        ) {
            return res.status(400).json({
                message: "A valid title and description are required"
            });
        }

        const project = await Project.findById(projectId);

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        if (!isProjectMember(project, req.user._id)) {
            return res.status(403).json({
                message: "You are not a member of this project"
            });
        }

        const existingBugs = await Bug.find({
            project: projectId,
            isDuplicate: { $ne: true }
        }).select(
            "title description status priority createdAt isDuplicate duplicateOf"
        );

        const similarBugs = findSimilarBugs(
            title.trim(),
            description.trim(),
            existingBugs
        );

        return res.status(200).json({ similarBugs });
    } catch (error) {
        console.error("Check duplicate bugs error:", error);

        return res.status(500).json({
            message: "Failed to check duplicate bugs"
        });
    }
};

const getBugs = async (req, res) => {
    try {
        const {
            search,
            status,
            priority,
            severity,
            project,
            duplicateType,
            sort,
            page,
            limit
        } = req.query;

        const projects = await Project.find({
            $or: [
                { members: req.user._id },
                { owner: req.user._id },
                {
                    roles: {
                        $elemMatch: {
                            user: req.user._id,
                            role: "admin"
                        }
                    }
                }
            ]
        }).select("_id");

        const projectIds = projects.map((item) => item._id);

        const filter = {
            project: { $in: projectIds }
        };

        if (project) {
            if (!isValidId(project)) {
                return res.status(400).json({
                    message: "Invalid project ID"
                });
            }

            const isMember = projectIds.some(
                (id) => toIdString(id) === toIdString(project)
            );

            if (!isMember) {
                return res.status(403).json({
                    message: "You are not a member of this project"
                });
            }

            filter.project = project;
        }

        if (search && search.trim()) {
            const trimmedSearch = search.trim();

            const escapedSearch = trimmedSearch.replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            const searchConditions = [
                {
                    title: {
                        $regex: escapedSearch,
                        $options: "i"
                    }
                },
                {
                    description: {
                        $regex: escapedSearch,
                        $options: "i"
                    }
                }
            ];

            const shortId = trimmedSearch.replace(/^BUG-/i, "");

            if (/^[a-fA-F0-9]{6}$/.test(shortId)) {
                searchConditions.push({
                    $expr: {
                        $regexMatch: {
                            input: { $toString: "$_id" },
                            regex: `${shortId}$`,
                            options: "i"
                        }
                    }
                });
            }

            if (mongoose.Types.ObjectId.isValid(trimmedSearch)) {
                searchConditions.push({
                    _id: new mongoose.Types.ObjectId(trimmedSearch)
                });
            }

            filter.$or = searchConditions;
        }

        if (status) {
            if (!VALID_STATUSES.includes(status)) {
                return res.status(400).json({
                    message: "Invalid bug status"
                });
            }

            filter.status = status;
        }

        if (priority) {
            if (!VALID_PRIORITIES.includes(priority)) {
                return res.status(400).json({
                    message: "Invalid priority"
                });
            }

            filter.priority = priority;
        }

        if (severity) {
            if (!VALID_SEVERITIES.includes(severity)) {
                return res.status(400).json({
                    message: "Invalid bug severity"
                });
            }

            filter.severity = severity;
        }

        if (duplicateType === "original") {
            filter.isDuplicate = { $ne: true };
            filter.duplicateOf = null;
        } else if (duplicateType === "duplicate") {
            filter.isDuplicate = true;
        } else if (duplicateType && duplicateType !== "all") {
            return res.status(400).json({
                message: "Invalid duplicate filter"
            });
        }

        const sortOrder = sort === "oldest" ? 1 : -1;

        const paginationRequested =
            page !== undefined || limit !== undefined;

        let bugsQuery = Bug.find(filter)
            .populate("createdBy", "name email")
            .populate("assignees", "name email")
            .populate("project", "name")
            .populate("duplicateOf", "title status")
            .sort({ createdAt: sortOrder, _id: sortOrder });

        if (!paginationRequested) {
            const bugs = await bugsQuery;

            return res.status(200).json(bugs);
        }

        const currentPage = Math.max(
            1,
            Number.parseInt(page, 10) || 1
        );

        const pageSize = Math.min(
            50,
            Math.max(1, Number.parseInt(limit, 10) || 10)
        );

        const totalBugs = await Bug.countDocuments(filter);
        const totalPages = Math.ceil(totalBugs / pageSize);

        const safePage = totalPages > 0
            ? Math.min(currentPage, totalPages)
            : 1;

        const bugs = await bugsQuery
            .skip((safePage - 1) * pageSize)
            .limit(pageSize);

        return res.status(200).json({
            bugs,
            currentPage: safePage,
            totalPages,
            totalBugs,
            pageSize
        });
    } catch (error) {
        console.error("Get bugs error:", error);

        return res.status(500).json({
            message: "Failed to fetch bugs"
        });
    }
};

const getBugById = async (req, res) => {
    try {
        const { bugId } = req.params;

        if (!isValidId(bugId)) {
            return res.status(400).json({
                message: "Invalid bug ID"
            });
        }

        const bug = await getBugWithRelations(bugId);

        if (!bug) {
            return res.status(404).json({
                message: "Bug not found"
            });
        }

        if (
            !bug.project ||
            !isProjectMember(bug.project, req.user._id)
        ) {
            return res.status(403).json({
                message: "You are not a member of this project"
            });
        }

        return res.status(200).json(bug);
    } catch (error) {
        console.error("Get bug by ID error:", error);

        return res.status(500).json({
            message: "Failed to fetch bug details"
        });
    }
};

const uploadBugAttachment = async (req, res) => {
    let uploadedPublicId = null;

    try {
        const { bugId } = req.params;

        if (!isValidId(bugId)) {
            return res.status(400).json({
                message: "Invalid bug ID"
            });
        }

        if (!req.file) {
            return res.status(400).json({
                message: "Please select an image to upload"
            });
        }

        const bug = await Bug.findById(bugId);

        if (!bug) {
            return res.status(404).json({
                message: "Bug not found"
            });
        }

        const project = await Project.findById(bug.project);

        if (!project || !isProjectMember(project, req.user._id)) {
            return res.status(403).json({
                message: "You are not a member of this project"
            });
        }

        const result = await uploadToCloudinary(req.file);

        if (!result?.secure_url || !result?.public_id) {
            throw new Error("Cloudinary did not return a valid image");
        }

        uploadedPublicId = result.public_id;

        const originalName = req.file.originalname;

        const attachment = {
            url: result.secure_url,
            publicId: result.public_id,
            originalName,
            uploadedBy: req.user._id,
            uploadedAt: new Date()
        };

        const activityEntry = {
            user: req.user._id,
            action: "added an attachment",
            attachmentName: originalName,
            timestamp: new Date()
        };

        const updatedBug = await Bug.findOneAndUpdate(
            { _id: bug._id },
            {
                $push: {
                    attachments: attachment,
                    activityLog: activityEntry
                },
                $inc: {
                    version: 1,
                    __v: 1
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedBug) {
            try {
                await deleteFromCloudinary(uploadedPublicId);
                uploadedPublicId = null;
            } catch (cleanupError) {
                console.error(
                    "Cloudinary cleanup after upload conflict failed:",
                    cleanupError
                );
            }

            const latestBug = await getPopulatedBug(bugId);

            return res.status(404).json({
                message: "Bug no longer exists",
                latestBug
            });
        }

        uploadedPublicId = null;

        const populatedBug = await getBugWithRelations(bugId);

        await emitBugUpdated(req, bugId, bug.project);

        return res.status(201).json(populatedBug);
    } catch (error) {
        console.error("Upload bug attachment error:", error);

        if (uploadedPublicId) {
            try {
                await deleteFromCloudinary(uploadedPublicId);
            } catch (cleanupError) {
                console.error(
                    "Cloudinary cleanup error:",
                    cleanupError
                );
            }
        }

        return res.status(500).json({
            message: "Failed to upload attachment"
        });
    }
};

const deleteBugAttachment = async (req, res) => {
    try {
        const { bugId, attachmentId } = req.params;

        if (!isValidId(bugId) || !isValidId(attachmentId)) {
            return res.status(400).json({
                message: "Invalid bug or attachment ID"
            });
        }

        const bug = await Bug.findById(bugId);

        if (!bug) {
            return res.status(404).json({
                message: "Bug not found"
            });
        }

        const project = await Project.findById(bug.project);

        if (!project || !isProjectMember(project, req.user._id)) {
            return res.status(403).json({
                message: "You are not a member of this project"
            });
        }

        const attachment = bug.attachments.id(attachmentId);

        if (!attachment) {
            return res.status(404).json({
                message: "Attachment not found"
            });
        }

        const isProjectManagerUser = canManageProject(
            project,
            req.user._id
        );

        const isIssueCreator =
            toIdString(bug.createdBy) ===
            toIdString(req.user._id);

        const isUploader =
            toIdString(attachment.uploadedBy) ===
            toIdString(req.user._id);

        if (
            !isProjectManagerUser &&
            !isIssueCreator &&
            !isUploader
        ) {
            return res.status(403).json({
                message:
                    "You can only delete your own attachments unless you are the Issue Creator, Project Owner, or Admin."
            });
        }

        const originalName =
            attachment.originalName || "attachment";

        const publicId = attachment.publicId;

        const activityEntry = {
            user: req.user._id,
            action: "removed an attachment",
            attachmentName: originalName,
            timestamp: new Date()
        };

        const updatedBug = await Bug.findOneAndUpdate(
            {
                _id: bug._id,
                "attachments._id": attachmentId
            },
            {
                $pull: {
                    attachments: { _id: attachmentId }
                },
                $push: {
                    activityLog: activityEntry
                },
                $inc: {
                    version: 1,
                    __v: 1
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedBug) {
            const latestBug = await getPopulatedBug(bugId);

            const attachmentStillExists =
                latestBug?.attachments?.some(
                    (item) =>
                        toIdString(item._id) ===
                        toIdString(attachmentId)
                );

            if (!attachmentStillExists) {
                return res.status(404).json({
                    message: "Attachment not found",
                    latestBug
                });
            }

            return res.status(404).json({
                message: "Attachment no longer exists",
                latestBug
            });
        }

        try {
            await deleteFromCloudinary(publicId);
        } catch (cloudinaryError) {
            console.error(
                "Cloudinary attachment cleanup failed:",
                cloudinaryError
            );
        }

        const populatedBug = await getBugWithRelations(bugId);

        await emitBugUpdated(req, bugId, bug.project);

        return res.status(200).json(populatedBug);
    } catch (error) {
        console.error("Delete bug attachment error:", error);

        return res.status(500).json({
            message: "Failed to delete attachment"
        });
    }
};

const toggleInvestigation = async (req, res) => {
    try {
        const { bugId } = req.params;
        const userId = req.user._id;

        if (!isValidId(bugId)) {
            return res.status(400).json({
                message: "Invalid bug ID"
            });
        }

        const bug = await Bug.findById(bugId);

        if (!bug) {
            return res.status(404).json({
                message: "Bug not found"
            });
        }

        const project = await Project.findById(bug.project);

        if (!project || !isProjectMember(project, userId)) {
            return res.status(403).json({
                message: "You are not a member of this project"
            });
        }

        const currentUserId = toIdString(userId);

        const alreadyInvestigating = (bug.investigators || []).some(
            (investigator) =>
                toIdString(investigator) === currentUserId
        );

        const isCreator =
            toIdString(bug.createdBy) === currentUserId;

        const isProjectManagerUser =
            canManageProject(project, userId);

        const isAssignee = (bug.assignees || []).some(
            (assignee) =>
                toIdString(assignee) === currentUserId
        );

        const canInvestigate =
            isProjectManagerUser ||
            isCreator ||
            isAssignee;

        if (!alreadyInvestigating && !canInvestigate) {
            return res.status(403).json({
                message:
                    "Only the Project Owner, Admin, bug Creator, or assigned user can investigate this bug."
            });
        }

        let updateFilter;
        let updateOperation;

        if (alreadyInvestigating) {
            updateFilter = {
                _id: bug._id,
                investigators: userId
            };

            updateOperation = {
                $pull: {
                    investigators: userId
                },
                $push: {
                    activityLog: {
                        user: userId,
                        action: "stopped investigating this bug",
                        timestamp: new Date()
                    }
                }
            };
        } else {
            updateFilter = {
                _id: bug._id,
                investigators: {
                    $ne: userId
                }
            };

            if (!isProjectManagerUser && !isCreator) {
                updateFilter.assignees = userId;
            }

            updateOperation = {
                $addToSet: {
                    investigators: userId
                },
                $push: {
                    activityLog: {
                        user: userId,
                        action: "started investigating this bug",
                        timestamp: new Date()
                    }
                }
            };
        }

        const updatedBug = await Bug.findOneAndUpdate(
            updateFilter,
            updateOperation,
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedBug) {
            const latestBug = await getPopulatedBug(bugId);

            if (!latestBug) {
                return res.status(404).json({
                    message: "Bug not found"
                });
            }

            const latestIsCreator =
                toIdString(latestBug.createdBy) === currentUserId;

            const latestIsAssignee = (
                latestBug.assignees || []
            ).some(
                (assignee) => toIdString(assignee) === currentUserId
            );

            const stillEligible =
                isProjectManagerUser ||
                latestIsCreator ||
                latestIsAssignee;

            if (!alreadyInvestigating && !stillEligible) {
                return res.status(403).json({
                    message:
                        "You are no longer assigned to this bug and cannot start an investigation."
                });
            }

            if (
                alreadyInvestigating &&
                !(latestBug.investigators || []).some(
                    (investigator) =>
                        toIdString(investigator) === currentUserId
                )
            ) {
                return res.status(200).json(latestBug);
            }

            return res.status(409).json({
                message:
                    "Investigation status changed by another teammate. Please try again.",
                latestBug
            });
        }

        const result = await getPopulatedBug(bugId);

        const io = req.app.get("io");

        if (io) {
            io.to(`bug-viewers:${bugId.toString()}`).emit(
                "bug-investigators-updated",
                {
                    bugId: bugId.toString(),
                    investigators: result?.investigators || []
                }
            );
        }

        await emitBugUpdated(req, bugId, bug.project);

        return res.status(200).json(result);
    } catch (error) {
        console.error("Toggle investigation error:", error);

        return res.status(500).json({
            message: "Failed to update investigation status"
        });
    }
};

const createBug = async (req, res) => {
    try {
        const {
            title,
            description,
            priority,
            severity,
            status,
            project: projectId,
            assignees,
            duplicateOf,
            reproductionSteps,
            expectedBehavior,
            actualBehavior,
            environment,
            errorLogs,
            dueDate
        } = req.body;

        const userId = req.user._id;

        if (typeof title !== "string" || !title.trim()) {
            return res.status(400).json({
                message: "Bug title is required"
            });
        }

        if (title.trim().length > 150) {
            return res.status(400).json({
                message: "Bug title cannot exceed 150 characters"
            });
        }

        const textFields = [
            ["description", description],
            ["reproductionSteps", reproductionSteps],
            ["expectedBehavior", expectedBehavior],
            ["actualBehavior", actualBehavior],
            ["environment", environment],
            ["errorLogs", errorLogs]
        ];

        for (const [field, value] of textFields) {
            if (value !== undefined && typeof value !== "string") {
                return res.status(400).json({
                    message: `${field} must be text`
                });
            }
        }

        if (!isValidId(projectId)) {
            return res.status(400).json({
                message: "Valid project ID is required"
            });
        }

        const project = await Project.findById(projectId);

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        if (!isProjectMember(project, userId)) {
            return res.status(403).json({
                message: "You are not a member of this project"
            });
        }

        const bugStatus = status || "open";
        const bugPriority = priority || "medium";
        const bugSeverity = severity || "medium";

        if (!VALID_STATUSES.includes(bugStatus)) {
            return res.status(400).json({
                message: "Invalid bug status"
            });
        }

        if (!VALID_PRIORITIES.includes(bugPriority)) {
            return res.status(400).json({
                message: "Invalid priority"
            });
        }

        if (!VALID_SEVERITIES.includes(bugSeverity)) {
            return res.status(400).json({
                message: "Invalid severity"
            });
        }

        let parsedDueDate = null;

        if (dueDate) {
            parsedDueDate = new Date(dueDate);

            if (Number.isNaN(parsedDueDate.getTime())) {
                return res.status(400).json({
                    message: "Invalid due date"
                });
            }
        }

        const parsedAssignees = parseAssignees(assignees);
        const assigneeIds = [];

        for (const assigneeId of parsedAssignees) {
            if (!isValidId(assigneeId)) {
                return res.status(400).json({
                    message: "Invalid assignee ID"
                });
            }

            if (!isProjectMember(project, assigneeId)) {
                return res.status(400).json({
                    message: "Assignees must be project members"
                });
            }

            if (
                !assigneeIds.some(
                    (item) =>
                        toIdString(item) === toIdString(assigneeId)
                )
            ) {
                assigneeIds.push(assigneeId);
            }
        }

        let masterBug = null;

        if (duplicateOf) {
            if (!isValidId(duplicateOf)) {
                return res.status(400).json({
                    message: "Invalid duplicate bug ID"
                });
            }

            const originalResult = await getOriginalBug(
                duplicateOf,
                projectId
            );

            if (originalResult.error === "not-original") {
                return res.status(400).json({
                    message:
                        "You can only link a bug to an original bug. Duplicate bugs cannot be used as masters."
                });
            }

            if (originalResult.error) {
                return res.status(400).json({
                    message:
                        "Duplicate target must belong to the same project"
                });
            }

            masterBug = originalResult.bug;
        }

        const activityLog = [
            {
                user: userId,
                action: "reported this bug"
            }
        ];

        if (masterBug) {
            activityLog.push({
                user: userId,
                action: "marked this bug as a duplicate of",
                relatedBug: masterBug._id,
                relatedBugTitle: masterBug.title
            });
        }

        const finalStatus = masterBug
            ? masterBug.status
            : bugStatus;

        const bug = new Bug({
            title: title.trim(),
            description: (description || "").trim(),
            priority: bugPriority,
            severity: bugSeverity,
            status: finalStatus,
            project: projectId,
            createdBy: userId,
            assignees: assigneeIds,
            reproductionSteps: (reproductionSteps || "").trim(),
            expectedBehavior: (expectedBehavior || "").trim(),
            actualBehavior: (actualBehavior || "").trim(),
            environment: (environment || "").trim(),
            errorLogs: (errorLogs || "").trim(),
            dueDate: parsedDueDate,
            isDuplicate: Boolean(masterBug),
            duplicateOf: masterBug ? masterBug._id : null,
            resolvedAt:
                finalStatus === "resolved" ? new Date() : null,
            activityLog,
            version: 1
        });

        await bug.save();

        const result = await getBugWithRelations(bug._id);

        if (assigneeIds.length > 0) {
            await sendBugNotifications(req, {
                recipients: assigneeIds,
                sender: userId,
                bug: bug._id,
                project: project._id,
                type: "bug_assigned",
                message: `You have been assigned to the bug "${bug.title}".`
            });
        }

        if (masterBug) {
            await emitBugUpdated(req, masterBug._id, projectId);
        }

        return res.status(201).json(result);
    } catch (error) {
        console.error("Create bug error:", error);

        return res.status(500).json({
            message: "Failed to create bug"
        });
    }
};

const updateBug = async (req, res) => {
    try {
        const { bugId } = req.params;

        if (!isValidId(bugId)) {
            return res.status(400).json({
                message: "Invalid bug ID"
            });
        }

        const bug = await Bug.findById(bugId);

        if (!bug) {
            return res.status(404).json({
                message: "Bug not found"
            });
        }

        const project = await Project.findById(bug.project);

        if (!project || !isProjectMember(project, req.user._id)) {
            return res.status(403).json({
                message: "You are not a member of this project"
            });
        }

        if (!canEditBug(bug, project, req.user._id)) {
            return res.status(403).json({
                message: "You do not have permission to edit this bug"
            });
        }

        const {
            title,
            description,
            reproductionSteps,
            expectedBehavior,
            actualBehavior,
            environment,
            errorLogs,
            investigationNotes,
            resolutionNotes,
            status,
            priority,
            severity,
            dueDate,
            assignees,
            duplicateOf,
            baseValues = {}
        } = req.body;

        if (
            baseValues === null ||
            typeof baseValues !== "object" ||
            Array.isArray(baseValues)
        ) {
            return res.status(400).json({
                message: "Invalid field baselines"
            });
        }

        const textFields = [
            ["title", title],
            ["description", description],
            ["reproductionSteps", reproductionSteps],
            ["expectedBehavior", expectedBehavior],
            ["actualBehavior", actualBehavior],
            ["environment", environment],
            ["errorLogs", errorLogs],
            ["investigationNotes", investigationNotes],
            ["resolutionNotes", resolutionNotes]
        ];

        for (const [field, value] of textFields) {
            if (value !== undefined && typeof value !== "string") {
                return res.status(400).json({
                    message: `${field} must be text`
                });
            }
        }

        if (title !== undefined && !title.trim()) {
            return res.status(400).json({
                message: "Bug title cannot be empty"
            });
        }

        if (status !== undefined && !VALID_STATUSES.includes(status)) {
            return res.status(400).json({
                message: "Invalid bug status"
            });
        }

        if (
            priority !== undefined &&
            !VALID_PRIORITIES.includes(priority)
        ) {
            return res.status(400).json({
                message: "Invalid priority"
            });
        }

        if (
            severity !== undefined &&
            !VALID_SEVERITIES.includes(severity)
        ) {
            return res.status(400).json({
                message: "Invalid severity"
            });
        }

        const userId = req.user._id;
        const currentUserId = toIdString(userId);
        const previousStatus = bug.status;
        const previousMasterId = toIdString(bug.duplicateOf);
        const previousMasterTitle = bug.duplicateOf
            ? (
                bug.duplicateOf.title ||
                (
                    await Bug.findById(bug.duplicateOf)
                        .select("title")
                )?.title ||
                bug.duplicateOf.toString()
            )
            : "";

        const updates = {};
        const changes = [];
        let investigatorsChanged = false;
        let linkingAsDuplicate = false;
        let newMasterId = null;
        let newMasterStatus = null;
        let newMasterTitle = "";

        const isUnlinkingDuplicate =
            duplicateOf !== undefined &&
            !duplicateOf &&
            (bug.isDuplicate || bug.duplicateOf);

        const isChangingDuplicateRelationship =
            duplicateOf !== undefined &&
            (
                isUnlinkingDuplicate ||
                (
                    Boolean(duplicateOf) &&
                    (
                        !bug.isDuplicate ||
                        toIdString(duplicateOf) !== previousMasterId
                    )
                )
            );

        if (
            isChangingDuplicateRelationship &&
            !canUnlinkDuplicate(bug, project, userId)
        ) {
            return res.status(403).json({
                message:
                    "Only the project Owner, Admin, or bug creator can link or unlink duplicate bugs."
            });
        }

        if (
            bug.isDuplicate &&
            bug.duplicateOf &&
            status !== undefined &&
            status !== bug.status &&
            !isUnlinkingDuplicate
        ) {
            return res.status(403).json({
                message:
                    "Unlink this duplicate from its master bug before changing its status."
            });
        }

        const addChange = (field, oldValue, newValue) => {
            changes.push({
                field,
                oldValue: oldValue ?? null,
                newValue: newValue ?? null
            });
        };

        const textFieldDefinitions = [
            ["title", title, "titleUpdatedBy"],
            ["description", description, "descriptionUpdatedBy"],
            [
                "reproductionSteps",
                reproductionSteps,
                "reproductionStepsUpdatedBy"
            ],
            [
                "expectedBehavior",
                expectedBehavior,
                "expectedBehaviorUpdatedBy"
            ],
            [
                "actualBehavior",
                actualBehavior,
                "actualBehaviorUpdatedBy"
            ],
            ["environment", environment, "environmentUpdatedBy"],
            ["errorLogs", errorLogs, "errorLogsUpdatedBy"],
            [
                "investigationNotes",
                investigationNotes,
                "investigationNotesUpdatedBy"
            ],
            [
                "resolutionNotes",
                resolutionNotes,
                "resolutionNotesUpdatedBy"
            ]
        ];

        for (const [field, value, updatedByField] of textFieldDefinitions) {
            if (value === undefined) continue;

            const trimmedValue = value.trim();
            const oldValue = bug[field] || "";

            if (trimmedValue !== oldValue) {
                updates[field] = trimmedValue;
                updates[updatedByField] = userId;

                addChange(field, oldValue, trimmedValue);
            }
        }

        if (status !== undefined && status !== bug.status) {
            updates.status = status;
            updates.resolvedAt =
                status === "resolved" ? new Date() : null;

            addChange("status", bug.status, status);
        }

        if (priority !== undefined && priority !== bug.priority) {
            updates.priority = priority;
            addChange("priority", bug.priority, priority);
        }

        if (severity !== undefined && severity !== bug.severity) {
            updates.severity = severity;
            addChange("severity", bug.severity, severity);
        }

        if (dueDate !== undefined) {
            let parsedDate = null;

            if (dueDate) {
                parsedDate = new Date(dueDate);

                if (Number.isNaN(parsedDate.getTime())) {
                    return res.status(400).json({
                        message: "Invalid due date"
                    });
                }
            }

            const oldDate = bug.dueDate
                ? new Date(bug.dueDate).toISOString()
                : null;

            const newDate = parsedDate
                ? parsedDate.toISOString()
                : null;

            if (oldDate !== newDate) {
                updates.dueDate = parsedDate;
                addChange("dueDate", oldDate, newDate);
            }
        }

        if (duplicateOf !== undefined) {
            if (duplicateOf) {
                if (!isValidId(duplicateOf)) {
                    return res.status(400).json({
                        message: "Invalid duplicate bug ID"
                    });
                }

                if (toIdString(duplicateOf) === toIdString(bug._id)) {
                    return res.status(400).json({
                        message: "A bug cannot be a duplicate of itself"
                    });
                }

                const originalResult = await getOriginalBug(
                    duplicateOf,
                    bug.project,
                    bug._id
                );

                if (originalResult.error === "circular") {
                    return res.status(400).json({
                        message:
                            "Circular duplicate relationships are not allowed"
                    });
                }

                if (originalResult.error === "not-original") {
                    return res.status(400).json({
                        message:
                            "Duplicate bugs cannot be selected as master bugs. Select an original bug instead."
                    });
                }

                if (originalResult.error) {
                    return res.status(400).json({
                        message:
                            "Duplicate target must belong to the same project"
                    });
                }

                newMasterId = originalResult.bug._id;
                newMasterTitle = originalResult.bug.title;

                const oldParentId = toIdString(bug.duplicateOf);
                const newParentId = toIdString(newMasterId);

                if (!bug.isDuplicate || oldParentId !== newParentId) {
                    newMasterStatus = originalResult.bug.status;
                    linkingAsDuplicate = true;

                    updates.isDuplicate = true;
                    updates.duplicateOf = newMasterId;

                    addChange(
                        "duplicateOf",
                        oldParentId || null,
                        newParentId
                    );

                    if (bug.status !== newMasterStatus) {
                        const existingStatusChange = changes.find(
                            (change) => change.field === "status"
                        );

                        if (existingStatusChange) {
                            existingStatusChange.newValue = newMasterStatus;
                        } else {
                            addChange(
                                "status",
                                bug.status,
                                newMasterStatus
                            );
                        }

                        updates.status = newMasterStatus;
                        updates.resolvedAt =
                            newMasterStatus === "resolved"
                                ? new Date()
                                : null;
                    } else {
                        delete updates.status;
                        delete updates.resolvedAt;

                        const statusChangeIndex = changes.findIndex(
                            (change) => change.field === "status"
                        );

                        if (statusChangeIndex !== -1) {
                            changes.splice(statusChangeIndex, 1);
                        }
                    }
                }
            } else if (bug.isDuplicate || bug.duplicateOf) {
                updates.isDuplicate = false;
                updates.duplicateOf = null;

                addChange(
                    "duplicateOf",
                    toIdString(bug.duplicateOf),
                    null
                );
            }
        }

        if (assignees !== undefined) {
            const parsedAssignees = parseAssignees(assignees);
            const assigneeIds = [];

            for (const assigneeId of parsedAssignees) {
                if (!isValidId(assigneeId)) {
                    return res.status(400).json({
                        message: "Invalid assignee ID"
                    });
                }

                if (!isProjectMember(project, assigneeId)) {
                    return res.status(400).json({
                        message: "Assignees must be project members"
                    });
                }

                if (
                    !assigneeIds.some(
                        (item) =>
                            toIdString(item) === toIdString(assigneeId)
                    )
                ) {
                    assigneeIds.push(assigneeId);
                }
            }

            const oldIds = (bug.assignees || []).map(toIdString);
            const newIds = assigneeIds.map(toIdString);

            const oldSorted = [...oldIds].sort();
            const newSorted = [...newIds].sort();

            const assigneesChanged =
                JSON.stringify(oldSorted) !== JSON.stringify(newSorted);

            if (assigneesChanged) {
                const expectedSelfUnassignIds = oldIds.filter(
                    (id) => id !== currentUserId
                );

                const isSelfUnassign =
                    oldIds.includes(currentUserId) &&
                    JSON.stringify([...expectedSelfUnassignIds].sort()) ===
                    JSON.stringify([...newIds].sort());

                if (
                    !canManageAssignees(bug, project, userId) &&
                    !isSelfUnassign
                ) {
                    return res.status(403).json({
                        message:
                            "You can only unassign yourself. Only the project Owner, Admin, or bug creator can manage other assignees."
                    });
                }

                updates.assignees = assigneeIds;
                addChange("assignees", oldIds, newIds);

                const oldInvestigatorIds = (
                    bug.investigators || []
                ).map(toIdString);

                const filteredInvestigators = (
                    bug.investigators || []
                ).filter((investigator) => {
                    const investigatorId = toIdString(investigator);

                    const isPrivileged =
                        canManageProject(project, investigatorId) ||
                        investigatorId === toIdString(bug.createdBy);

                    const isStillAssigned =
                        newIds.includes(investigatorId);

                    return isPrivileged || isStillAssigned;
                });

                const newInvestigatorIds =
                    filteredInvestigators.map(toIdString);

                investigatorsChanged =
                    JSON.stringify([...oldInvestigatorIds].sort()) !==
                    JSON.stringify([...newInvestigatorIds].sort());

                if (investigatorsChanged) {
                    updates.investigators = filteredInvestigators;
                }
            }
        }

        if (changes.length === 0) {
            const result = await getBugWithRelations(bug._id);
            return res.status(200).json(result);
        }

        const changedFields = changes.map((change) => change.field);
        const baselineFields = changedFields.filter(
            (field) =>
                field !== "investigators" &&
                (
                    field !== "status" ||
                    status !== undefined ||
                    Object.prototype.hasOwnProperty.call(updates, "status")
                )
        );

        const baselineClauses = [];

        try {
            for (const field of baselineFields) {
                if (!Object.prototype.hasOwnProperty.call(baseValues, field)) {
                    return res.status(400).json({
                        message: `A baseline value is required for the edited field: ${field}`
                    });
                }

                const baselineField =
                    field === "assignees" ? "selectedAssignees" : field;

                baselineClauses.push(
                    buildFieldBaselineClause(
                        baselineField,
                        baseValues[field]
                    )
                );
            }
        } catch (baselineError) {
            return res.status(400).json({
                message: baselineError.message || "Invalid field baseline"
            });
        }

        const atomicFilter = {
            _id: bug._id,
            $and: baselineClauses
        };

        const activityEntries = [];
        const addActivity = (action, extra = {}) => {
            activityEntries.push({
                user: userId,
                action,
                timestamp: new Date(),
                ...extra
            });
        };

        const diagnosticLabels = {
            reproductionSteps: "reproduction steps",
            expectedBehavior: "expected behavior",
            actualBehavior: "actual behavior",
            environment: "environment",
            errorLogs: "error logs",
            investigationNotes: "investigation notes",
            resolutionNotes: "resolution notes"
        };

        for (const change of changes) {
            const { field, oldValue, newValue } = change;

            if (field === "title") {
                addActivity("changed the title");
                continue;
            }

            if (field === "description") {
                addActivity(
                    newValue
                        ? "changed the description"
                        : "removed the description"
                );
                continue;
            }

            if (diagnosticLabels[field]) {
                addActivity(
                    newValue
                        ? `updated ${diagnosticLabels[field]}`
                        : `removed ${diagnosticLabels[field]}`
                );
                continue;
            }

            if (field === "status" && linkingAsDuplicate) {
                continue;
            }

            if (field === "status") {
                addActivity(
                    `changed status from ${formatActivityValue(oldValue)} to ${formatActivityValue(newValue)}`
                );
                continue;
            }

            if (field === "priority") {
                addActivity(
                    `changed priority from ${formatActivityValue(oldValue)} to ${formatActivityValue(newValue)}`
                );
                continue;
            }

            if (field === "severity") {
                addActivity(
                    `changed severity from ${formatActivityValue(oldValue)} to ${formatActivityValue(newValue)}`
                );
                continue;
            }

            if (field === "dueDate") {
                if (!newValue) {
                    addActivity("removed the due date");
                } else if (!oldValue) {
                    addActivity(
                        `set the due date to ${formatActivityDate(newValue)}`
                    );
                } else {
                    addActivity(
                        `changed due date from ${formatActivityDate(oldValue)} to ${formatActivityDate(newValue)}`
                    );
                }
                continue;
            }

            if (field === "assignees") {
                const oldIds = Array.isArray(oldValue) ? oldValue : [];
                const newIds = Array.isArray(newValue) ? newValue : [];

                const addedIds = newIds.filter(
                    (id) => !oldIds.includes(id)
                );

                const removedIds = oldIds.filter(
                    (id) => !newIds.includes(id)
                );

                if (addedIds.length > 0) {
                    const addedSubjects = [];

                    if (addedIds.includes(currentUserId)) {
                        addedSubjects.push("themselves");
                    }

                    const otherAddedIds = addedIds.filter(
                        (id) => id !== currentUserId
                    );

                    if (otherAddedIds.length > 0) {
                        const otherAddedNames =
                            await getAssigneeNames(otherAddedIds);

                        addedSubjects.push(...otherAddedNames);
                    }

                    addActivity(
                        `assigned ${joinNames(addedSubjects)}`
                    );
                }

                if (removedIds.length > 0) {
                    const removedSubjects = [];

                    if (removedIds.includes(currentUserId)) {
                        removedSubjects.push("themselves");
                    }

                    const otherRemovedIds = removedIds.filter(
                        (id) => id !== currentUserId
                    );

                    if (otherRemovedIds.length > 0) {
                        const otherRemovedNames =
                            await getAssigneeNames(otherRemovedIds);

                        removedSubjects.push(...otherRemovedNames);
                    }

                    addActivity(
                        `unassigned ${joinNames(removedSubjects)}`
                    );
                }

                continue;
            }

            if (field === "duplicateOf") {
                if (newValue) {
                    addActivity(
                        "marked this bug as a duplicate of",
                        {
                            relatedBug: newMasterId,
                            relatedBugTitle: newMasterTitle
                        }
                    );
                } else {
                    addActivity(
                        "removed the duplicate link with",
                        {
                            relatedBug: previousMasterId || null,
                            relatedBugTitle: previousMasterTitle
                        }
                    );
                }
            }
        }

        const updatedBug = await Bug.findOneAndUpdate(
            atomicFilter,
            {
                $set: updates,
                $inc: {
                    version: 1,
                    __v: 1
                },
                $push: {
                    activityLog: {
                        $each: activityEntries
                    }
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedBug) {
            const latestBug = await getBugWithRelations(bug._id);

            return res.status(409).json({
                message:
                    "One or more fields you edited were changed by another teammate. Review the latest values before deciding how to continue.",
                conflictFields: changedFields,
                latestBug
            });
        }

        const affectedBugIds = new Set([
            toIdString(updatedBug._id)
        ]);

        if (previousMasterId) {
            affectedBugIds.add(previousMasterId);
        }

        if (linkingAsDuplicate && newMasterId) {
            affectedBugIds.add(toIdString(newMasterId));

            const childBugs = await Bug.find({
                project: updatedBug.project,
                duplicateOf: updatedBug._id,
                isDuplicate: true
            }).select("_id");

            const childIds = childBugs.map((item) => item._id);

            if (childIds.length > 0) {
                const syncedAt = new Date();

                await Bug.updateMany(
                    {
                        _id: { $in: childIds }
                    },
                    {
                        $set: {
                            duplicateOf: newMasterId,
                            status: newMasterStatus,
                            isDuplicate: true,
                            resolvedAt:
                                newMasterStatus === "resolved"
                                    ? syncedAt
                                    : null
                        },
                        $inc: {
                            version: 1,
                            __v: 1
                        },
                        $push: {
                            activityLog: {
                                user: userId,
                                action:
                                    "duplicate relationship moved to the new master bug",
                                relatedBug: newMasterId,
                                relatedBugTitle: newMasterTitle,
                                timestamp: syncedAt
                            }
                        }
                    }
                );

                childIds.forEach((id) =>
                    affectedBugIds.add(toIdString(id))
                );
            }
        }

        if (
            !updatedBug.isDuplicate &&
            updatedBug.status !== previousStatus
        ) {
            const childBugs = await Bug.find({
                project: updatedBug.project,
                duplicateOf: updatedBug._id,
                isDuplicate: true
            }).select("_id");

            const childIds = childBugs.map((item) => item._id);

            if (childIds.length > 0) {
                const syncedAt = new Date();

                await Bug.updateMany(
                    {
                        _id: { $in: childIds }
                    },
                    {
                        $set: {
                            status: updatedBug.status,
                            resolvedAt:
                                updatedBug.status === "resolved"
                                    ? syncedAt
                                    : null
                        },
                        $inc: {
                            version: 1,
                            __v: 1
                        }
                    }
                );

                childIds.forEach((id) =>
                    affectedBugIds.add(toIdString(id))
                );
            }
        }

        for (const affectedBugId of affectedBugIds) {
            await emitBugUpdated(
                req,
                affectedBugId,
                updatedBug.project
            );
        }

        const result = await getBugWithRelations(updatedBug._id);

        if (investigatorsChanged) {
            const io = req.app.get("io");

            if (io) {
                io.to(`bug-viewers:${updatedBug._id.toString()}`).emit(
                    "bug-investigators-updated",
                    {
                        bugId: updatedBug._id.toString(),
                        investigators: result?.investigators || []
                    }
                );
            }
        }

        const assigneeChange = changes.find(
            (change) => change.field === "assignees"
        );

        if (assigneeChange) {
            const oldIds = Array.isArray(assigneeChange.oldValue)
                ? assigneeChange.oldValue
                : [];

            const newIds = Array.isArray(assigneeChange.newValue)
                ? assigneeChange.newValue
                : [];

            const addedIds = newIds.filter(
                (id) => !oldIds.includes(id)
            );

            const removedIds = oldIds.filter(
                (id) => !newIds.includes(id)
            );

            if (addedIds.length > 0) {
                await sendBugNotifications(req, {
                    recipients: addedIds,
                    sender: userId,
                    bug: updatedBug._id,
                    project: updatedBug.project,
                    type: "bug_assigned",
                    message: `You have been assigned to the bug "${updatedBug.title}".`
                });
            }

            if (removedIds.length > 0) {
                await sendBugNotifications(req, {
                    recipients: removedIds,
                    sender: userId,
                    bug: updatedBug._id,
                    project: updatedBug.project,
                    type: "bug_unassigned",
                    message: `You have been unassigned from the bug "${updatedBug.title}".`
                });
            }
        }

        const importantChanges = changes.filter((change) =>
            ["status", "priority", "severity", "dueDate"].includes(
                change.field
            )
        );

        if (importantChanges.length > 0) {
            const recipients = [
                toIdString(updatedBug.createdBy),
                ...(updatedBug.assignees || []).map(toIdString)
            ];

            const fieldLabels = {
                status: "status",
                priority: "priority",
                severity: "severity",
                dueDate: "due date"
            };

            const changedLabels = importantChanges
                .filter(
                    (change) =>
                        !(change.field === "status" && linkingAsDuplicate)
                )
                .map((change) => fieldLabels[change.field]);

            if (changedLabels.length > 0) {
                await sendBugNotifications(req, {
                    recipients,
                    sender: userId,
                    bug: updatedBug._id,
                    project: updatedBug.project,
                    type: "bug_updated",
                    message: `The ${changedLabels.join(", ")} of bug "${updatedBug.title}" has been updated.`
                });
            }
        }

        return res.status(200).json(result);
    } catch (error) {
        console.error("Update bug error:", error);

        return res.status(500).json({
            message: "Failed to update bug"
        });
    }
};

const deleteBug = async (req, res) => {
    try {
        const { bugId } = req.params;

        if (!isValidId(bugId)) {
            return res.status(400).json({
                message: "Invalid bug ID"
            });
        }

        const bug = await Bug.findById(bugId);

        if (!bug) {
            return res.status(404).json({
                message: "Bug not found"
            });
        }

        const project = await Project.findById(bug.project);

        if (!project || !isProjectMember(project, req.user._id)) {
            return res.status(403).json({
                message: "You are not a member of this project"
            });
        }

        if (!canDeleteBug(bug, project, req.user._id)) {
            return res.status(403).json({
                message:
                    "Only the project Owner, Admin, or bug creator can delete this bug"
            });
        }

        const affectedBugIds = new Set();

        if (bug.duplicateOf) {
            affectedBugIds.add(toIdString(bug.duplicateOf));
        }

        if (!bug.isDuplicate) {
            const childBugs = await Bug.find({
                project: bug.project,
                duplicateOf: bug._id,
                isDuplicate: true
            }).select("_id");

            const childIds = childBugs.map((item) => item._id);

            if (childIds.length > 0) {
                const unlinkedAt = new Date();

                await Bug.updateMany(
                    {
                        _id: { $in: childIds }
                    },
                    {
                        $set: {
                            isDuplicate: false,
                            duplicateOf: null
                        },
                        $inc: {
                            version: 1,
                            __v: 1
                        },
                        $push: {
                            activityLog: {
                                user: req.user._id,
                                action:
                                    "became an independent bug because its master bug was permanently deleted",
                                timestamp: unlinkedAt
                            }
                        }
                    }
                );

                childIds.forEach((id) =>
                    affectedBugIds.add(toIdString(id))
                );
            }
        }

        const attachments = bug.attachments || [];

        if (attachments.length > 0) {
            const deletionResults = await Promise.allSettled(
                attachments.map((attachment) =>
                    deleteFromCloudinary(attachment.publicId)
                )
            );

            const failedDeletions = deletionResults.filter(
                (result) => result.status === "rejected"
            );

            if (failedDeletions.length > 0) {
                console.error(
                    "Some Cloudinary attachments could not be deleted:",
                    failedDeletions
                );

                return res.status(500).json({
                    message:
                        "Could not delete all bug attachments. The bug was not deleted. Please try again."
                });
            }
        }

        const deletionRecipients = [
            toIdString(bug.createdBy),
            ...(bug.assignees || []).map(toIdString)
        ];

        await sendBugNotifications(req, {
            recipients: deletionRecipients,
            sender: req.user._id,
            project: project._id,
            type: "bug_deleted",
            message: `The bug "${bug.title}" has been deleted from project "${project.name}".`
        });

        await Comment.deleteMany({
            bug: bug._id
        });

        await bug.deleteOne();

        for (const affectedBugId of affectedBugIds) {
            await emitBugUpdated(
                req,
                affectedBugId,
                bug.project
            );
        }

        return res.status(200).json({
            message: "Bug permanently deleted successfully"
        });
    } catch (error) {
        console.error("Delete bug error:", error);

        return res.status(500).json({
            message: "Failed to permanently delete bug"
        });
    }
};

module.exports = {
    getBugs,
    getBugById,
    toggleInvestigation,
    createBug,
    updateBug,
    deleteBug,
    checkDuplicateBugs,
    uploadBugAttachment,
    deleteBugAttachment
};