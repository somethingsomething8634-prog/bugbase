const mongoose = require("mongoose");

const Project = require("../models/Project");
const User = require("../models/User");
const Bug = require("../models/Bug");
const Comment = require("../models/Comment");
const Invitation = require("../models/Invitation");
const cloudinary = require("../config/cloudinary");

const {
    createNotifications
} = require("../utils/notificationService");

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const isProjectOwner = (project, userId) => {
    return project.owner?.toString() === userId.toString();
};

const isProjectAdmin = (project, userId) => {
    if (isProjectOwner(project, userId)) return false;

    return project.roles?.some(
        (item) =>
            item.user?.toString() === userId.toString() &&
            item.role === "admin"
    ) || false;
};

const canManageProject = (project, userId) => {
    return (
        isProjectOwner(project, userId) ||
        isProjectAdmin(project, userId)
    );
};

const isProjectMember = (project, userId) => {
    return (
        isProjectOwner(project, userId) ||
        isProjectAdmin(project, userId) ||
        project.members?.some(
            (member) => member.toString() === userId.toString()
        ) ||
        false
    );
};

const projectAccessQuery = (userId) => ({
    $or: [
        { members: userId },
        { owner: userId },
        {
            roles: {
                $elemMatch: {
                    user: userId,
                    role: "admin"
                }
            }
        }
    ]
});

const populateProject = async (project) => {
    await project.populate("members", "name email");
    await project.populate("roles.user", "name email");
    await project.populate("owner", "name email");
    await project.populate("createdBy", "name email");

    return project;
};

const emitProjectUpdate = (req, projectId) => {
    const io = req.app.get("io");

    if (io) {
        io.to(`project:${projectId}`).emit("project-updated", {
            projectId: projectId.toString()
        });
    }
};

const sendProjectNotifications = async (req, data) => {
    try {
        await createNotifications({
            ...data,
            io: req.app.get("io")
        });
    } catch (error) {
        console.error("Project notification error:", error);
    }
};

const deleteFromCloudinary = (publicId) =>
    cloudinary.uploader.destroy(publicId, {
        resource_type: "image"
    });

const getProjects = async (req, res) => {
    try {
        const projects = await Project.find(
            projectAccessQuery(req.user._id)
        )
            .populate("members", "name email")
            .populate("roles.user", "name email")
            .populate("owner", "name email")
            .populate("createdBy", "name email")
            .sort({ createdAt: -1 });

        return res.json(projects);
    } catch (error) {
        console.error("Get projects error:", error);
        return res.status(500).json({
            message: "Failed to fetch projects"
        });
    }
};

const getProjectById = async (req, res) => {
    try {
        const { projectId } = req.params;

        if (!isValidId(projectId)) {
            return res.status(400).json({
                message: "Invalid project ID"
            });
        }

        const project = await Project.findOne({
            _id: projectId,
            ...projectAccessQuery(req.user._id)
        });

        if (!project) {
            return res.status(404).json({
                message: "Project not found or access denied"
            });
        }

        await populateProject(project);

        return res.json(project);
    } catch (error) {
        console.error("Get project error:", error);
        return res.status(500).json({
            message: "Failed to fetch project"
        });
    }
};

const createProject = async (req, res) => {
    try {
        const { name, description } = req.body;

        if (typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                message: "Project name is required"
            });
        }

        if (name.trim().length > 100) {
            return res.status(400).json({
                message: "Project name cannot exceed 100 characters"
            });
        }

        if (
            description !== undefined &&
            typeof description !== "string"
        ) {
            return res.status(400).json({
                message: "Description must be text"
            });
        }

        const trimmedDescription = description?.trim() || "";

        if (trimmedDescription.length > 500) {
            return res.status(400).json({
                message: "Description cannot exceed 500 characters"
            });
        }

        const project = await Project.create({
            name: name.trim(),
            description: trimmedDescription,
            createdBy: req.user._id,
            owner: req.user._id,
            members: [req.user._id],
            roles: []
        });

        await populateProject(project);

        return res.status(201).json({
            message: "Project created successfully",
            project
        });
    } catch (error) {
        console.error("Create project error:", error);
        return res.status(500).json({
            message: "Failed to create project"
        });
    }
};

const addProjectMember = async (req, res) => {
    try {
        const { projectId } = req.params;
        const { email } = req.body;

        if (!isValidId(projectId)) {
            return res.status(400).json({
                message: "Invalid project ID"
            });
        }

        if (typeof email !== "string" || !email.trim()) {
            return res.status(400).json({
                message: "Email is required"
            });
        }

        const project = await Project.findById(projectId);

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        if (!canManageProject(project, req.user._id)) {
            return res.status(403).json({
                message: "Only the Owner or Admin can add members"
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (!user) {
            return res.status(404).json({
                message: "User not found. Ask them to register first."
            });
        }

        if (isProjectMember(project, user._id)) {
            return res.status(400).json({
                message: "User is already a project member"
            });
        }

        project.members.push(user._id);
        project.roles.push({
            user: user._id,
            role: "member"
        });

        await project.save();

        emitProjectUpdate(req, project._id);

        await sendProjectNotifications(req, {
            recipients: [user._id],
            sender: req.user._id,
            project: project._id,
            type: "project_member_added",
            message: `You were added to project "${project.name}".`,
            linkTo: `/projects/${project._id}`
        });

        await populateProject(project);

        return res.json({
            message: "Member added successfully",
            project
        });
    } catch (error) {
        console.error("Add member error:", error);
        return res.status(500).json({
            message: "Failed to add member"
        });
    }
};

const updateProject = async (req, res) => {
    try {
        const { projectId } = req.params;
        const { name, description } = req.body;

        if (!isValidId(projectId)) {
            return res.status(400).json({
                message: "Invalid project ID"
            });
        }

        if (
            name !== undefined &&
            (typeof name !== "string" || !name.trim())
        ) {
            return res.status(400).json({
                message: "Project name cannot be empty"
            });
        }

        if (name !== undefined && name.trim().length > 100) {
            return res.status(400).json({
                message: "Project name cannot exceed 100 characters"
            });
        }

        if (
            description !== undefined &&
            typeof description !== "string"
        ) {
            return res.status(400).json({
                message: "Description must be text"
            });
        }

        if (
            description !== undefined &&
            description.trim().length > 500
        ) {
            return res.status(400).json({
                message: "Description cannot exceed 500 characters"
            });
        }

        const project = await Project.findById(projectId);

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        if (!canManageProject(project, req.user._id)) {
            return res.status(403).json({
                message: "Only the Owner or Admin can update project details"
            });
        }

        if (name !== undefined) {
            project.name = name.trim();
        }

        if (description !== undefined) {
            project.description = description.trim();
        }

        await project.save();
        await populateProject(project);

        return res.json({
            message: "Project updated successfully",
            project
        });
    } catch (error) {
        console.error("Update project error:", error);
        return res.status(500).json({
            message: "Failed to update project"
        });
    }
};

const deleteProject = async (req, res) => {
    try {
        const { projectId } = req.params;

        if (!isValidId(projectId)) {
            return res.status(400).json({
                message: "Invalid project ID"
            });
        }

        const project = await Project.findById(projectId);

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        if (!isProjectOwner(project, req.user._id)) {
            return res.status(403).json({
                message: "Only the project Owner can delete this project"
            });
        }

        const bugs = await Bug.find({
            project: projectId
        }).select("_id attachments");

        const bugIds = bugs.map((bug) => bug._id);

        const attachments = bugs.flatMap((bug) =>
            (bug.attachments || []).filter(
                (attachment) =>
                    attachment.publicId &&
                    attachment.publicId.trim()
            )
        );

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
                    "Some Cloudinary project attachments could not be deleted:",
                    failedDeletions
                );

                return res.status(500).json({
                    message:
                        "Could not delete all project attachments. The project was not deleted. Please try again."
                });
            }
        }

        const projectInvitations = await Invitation.find({
            project: projectId
        }).select("invitedUser");

        const invitationRecipients = [
            ...new Set(
                projectInvitations.map((invitation) =>
                    invitation.invitedUser.toString()
                )
            )
        ];

        const projectRecipients = [
            ...(project.members || []),
            project.owner,
            ...(project.roles || [])
                .filter((item) => item.role === "admin")
                .map((item) => item.user)
        ];

        await sendProjectNotifications(req, {
            recipients: projectRecipients,
            sender: req.user._id,
            project: null,
            type: "project_deleted",
            message: `Project "${project.name}" was deleted.`,
            linkTo: null
        });

        await Invitation.deleteMany({
            project: projectId
        });

        const io = req.app.get("io");

        if (io) {
            invitationRecipients.forEach((userId) => {
                io.to(`user:${userId}`).emit(
                    "invitations-updated",
                    {
                        action: "project_deleted"
                    }
                );
            });
        }

        if (bugIds.length > 0) {
            await Comment.deleteMany({
                bug: { $in: bugIds }
            });

            await Bug.deleteMany({
                project: projectId
            });
        }

        await project.deleteOne();

        return res.json({
            message:
                "Project, bugs, comments, attachments and invitations permanently deleted"
        });
    } catch (error) {
        console.error("Delete project error:", error);

        return res.status(500).json({
            message: "Failed to permanently delete project"
        });
    }
};

const removeProjectMember = async (req, res) => {
    try {
        const { projectId, userId } = req.params;

        if (!isValidId(projectId) || !isValidId(userId)) {
            return res.status(400).json({
                message: "Invalid ID"
            });
        }

        const project = await Project.findById(projectId);

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        const isOwner = isProjectOwner(project, req.user._id);
        const isAdmin = isProjectAdmin(project, req.user._id);

        if (!isOwner && !isAdmin) {
            return res.status(403).json({
                message: "Only the Owner or Admin can remove members"
            });
        }

        if (!isProjectMember(project, userId)) {
            return res.status(404).json({
                message: "User is not a project member"
            });
        }

        if (userId.toString() === req.user._id.toString()) {
            return res.status(400).json({
                message: "You cannot remove yourself. Use Leave Project instead."
            });
        }

        if (isProjectOwner(project, userId)) {
            return res.status(403).json({
                message: "The project Owner cannot be removed"
            });
        }

        project.members = project.members.filter(
            (member) => member.toString() !== userId.toString()
        );

        project.roles = project.roles.filter(
            (item) => item.user.toString() !== userId.toString()
        );

        await project.save();

        emitProjectUpdate(req, project._id);

        await Bug.updateMany(
            { project: projectId },
            {
                $pull: {
                    assignees: userId,
                    investigators: userId
                }
            }
        );

        await sendProjectNotifications(req, {
            recipients: [userId],
            sender: req.user._id,
            project: project._id,
            type: "project_member_removed",
            message: `You were removed from project "${project.name}".`,
            linkTo: null
        });

        await populateProject(project);

        return res.json({
            message: "Member removed successfully",
            project
        });
    } catch (error) {
        console.error("Remove member error:", error);
        return res.status(500).json({
            message: "Failed to remove member"
        });
    }
};

const updateProjectMemberRole = async (req, res) => {
    try {
        const { projectId, userId } = req.params;
        const { role } = req.body;

        if (!isValidId(projectId) || !isValidId(userId)) {
            return res.status(400).json({
                message: "Invalid ID"
            });
        }

        if (!["admin", "member"].includes(role)) {
            return res.status(400).json({
                message: "Role must be admin or member"
            });
        }

        const project = await Project.findById(projectId);

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        const isOwner = isProjectOwner(project, req.user._id);
        const isAdmin = isProjectAdmin(project, req.user._id);

        if (!isOwner && !isAdmin) {
            return res.status(403).json({
                message: "Only the Owner or Admin can update member roles"
            });
        }

        if (!isProjectMember(project, userId)) {
            return res.status(404).json({
                message: "User is not a project member"
            });
        }

        if (isProjectOwner(project, userId)) {
            return res.status(403).json({
                message: "The Owner has a separate role and cannot be changed here"
            });
        }

        const roleEntry = project.roles.find(
            (item) => item.user.toString() === userId.toString()
        );

        if (!roleEntry) {
            return res.status(400).json({
                message: "Member role record not found"
            });
        }

        if (
            isAdmin &&
            userId.toString() === req.user._id.toString()
        ) {
            return res.status(403).json({
                message: "Admins cannot change their own role"
            });
        }

        if (
            isAdmin &&
            roleEntry.role === "admin" &&
            role === "member"
        ) {
            return res.status(403).json({
                message: "Only the project Owner can demote an Admin"
            });
        }

        const previousRole = roleEntry.role;

        roleEntry.role = role;

        await project.save();

        if (previousRole !== role) {
            emitProjectUpdate(req, project._id);

            const roleMessage = role === "admin"
                ? `You were promoted to Admin in project "${project.name}".`
                : `Your Admin role was changed to Member in project "${project.name}".`;

            await sendProjectNotifications(req, {
                recipients: [userId],
                sender: req.user._id,
                project: project._id,
                type: role === "admin"
                    ? "project_admin_promoted"
                    : "project_admin_demoted",
                message: roleMessage,
                linkTo: `/projects/${project._id}`
            });
        }

        await populateProject(project);

        return res.json({
            message: "Member role updated successfully",
            project
        });
    } catch (error) {
        console.error("Update member role error:", error);
        return res.status(500).json({
            message: "Failed to update member role"
        });
    }
};

const transferProjectOwnership = async (req, res) => {
    try {
        const { projectId } = req.params;
        const { newOwnerId } = req.body;

        if (!isValidId(projectId) || !isValidId(newOwnerId)) {
            return res.status(400).json({
                message: "Invalid project or new Owner ID"
            });
        }

        const project = await Project.findById(projectId);

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        if (!isProjectOwner(project, req.user._id)) {
            return res.status(403).json({
                message: "Only the current Owner can transfer ownership"
            });
        }

        if (newOwnerId.toString() === project.owner.toString()) {
            return res.status(400).json({
                message: "This user is already the project Owner"
            });
        }

        if (!isProjectMember(project, newOwnerId)) {
            return res.status(400).json({
                message: "New Owner must already be a project member"
            });
        }

        const newOwner = await User.findById(newOwnerId);

        if (!newOwner) {
            return res.status(404).json({
                message: "New Owner account not found"
            });
        }

        const previousOwnerId = project.owner;

        if (!project.members.some(
            (member) => member.toString() === previousOwnerId.toString()
        )) {
            project.members.push(previousOwnerId);
        }

        project.roles = project.roles.filter(
            (item) =>
                item.user.toString() !== previousOwnerId.toString() &&
                item.user.toString() !== newOwnerId.toString()
        );

        project.roles.push({
            user: previousOwnerId,
            role: "member"
        });

        project.owner = newOwnerId;

        project.ownershipHistory.push({
            previousOwner: previousOwnerId,
            newOwner: newOwnerId,
            transferredAt: new Date()
        });

        await project.save();

        emitProjectUpdate(req, project._id);

        await sendProjectNotifications(req, {
            recipients: [newOwnerId],
            sender: req.user._id,
            project: project._id,
            type: "project_ownership_transferred",
            message: `You are now the Owner of project "${project.name}".`,
            linkTo: `/projects/${project._id}`
        });

        await populateProject(project);

        return res.json({
            message: "Project ownership transferred successfully",
            project
        });
    } catch (error) {
        console.error("Transfer ownership error:", error);
        return res.status(500).json({
            message: "Failed to transfer project ownership"
        });
    }
};

const leaveProject = async (req, res) => {
    try {
        const { projectId } = req.params;
        const userId = req.user._id;

        if (!isValidId(projectId)) {
            return res.status(400).json({
                message: "Invalid project ID"
            });
        }

        const project = await Project.findById(projectId);

        if (!project) {
            return res.status(404).json({
                message: "Project not found"
            });
        }

        if (!isProjectMember(project, userId)) {
            return res.status(400).json({
                message: "You are not a member of this project"
            });
        }

        if (isProjectOwner(project, userId)) {
            return res.status(403).json({
                message: "Transfer project ownership before leaving"
            });
        }

        const projectManagers = [
            project.owner,
            ...(project.roles || [])
                .filter((item) => item.role === "admin")
                .map((item) => item.user)
        ];

        project.members = project.members.filter(
            (member) => member.toString() !== userId.toString()
        );

        project.roles = project.roles.filter(
            (item) => item.user.toString() !== userId.toString()
        );

        await project.save();

        emitProjectUpdate(req, project._id);

        await Bug.updateMany(
            { project: projectId },
            {
                $pull: {
                    assignees: userId,
                    investigators: userId
                }
            }
        );

        await sendProjectNotifications(req, {
            recipients: projectManagers,
            sender: userId,
            project: project._id,
            type: "project_member_left",
            message: `${req.user.name || "A member"} left project "${project.name}".`,
            linkTo: `/projects/${project._id}`
        });

        return res.json({
            message: "You have left the project successfully"
        });
    } catch (error) {
        console.error("Leave project error:", error);
        return res.status(500).json({
            message: "Failed to leave project"
        });
    }
};

const getProjectAnalytics = async (req, res) => {
    try {
        const { projectId } = req.params;

        if (!isValidId(projectId)) {
            return res.status(400).json({
                message: "Invalid project ID"
            });
        }

        const project = await Project.findOne({
            _id: projectId,
            ...projectAccessQuery(req.user._id)
        });

        if (!project) {
            return res.status(404).json({
                message: "Project not found or access denied"
            });
        }

        const allBugs = await Bug.find({
            project: projectId
        }).select("_id isDuplicate");

        const totalReports = allBugs.length;

        const duplicateReports = allBugs.filter(
            (bug) => bug.isDuplicate === true
        ).length;

        const bugs = await Bug.find({
            project: projectId,
            isDuplicate: { $ne: true }
        }).populate("assignees", "name email");

        const statusCounts = {};
        const severityCounts = {};
        const developerWorkload = {};

        const now = new Date();
        const monthlyStats = [];

        for (let i = 5; i >= 0; i--) {
            const date = new Date(
                Date.UTC(
                    now.getUTCFullYear(),
                    now.getUTCMonth() - i,
                    1
                )
            );

            const key = `${date.getUTCFullYear()}-${String(
                date.getUTCMonth() + 1
            ).padStart(2, "0")}`;

            monthlyStats.push({
                key,
                month: date.toLocaleString("en-US", {
                    month: "short",
                    timeZone: "UTC"
                }),
                created: 0,
                resolved: 0
            });
        }

        const monthlyMap = new Map(
            monthlyStats.map((item) => [item.key, item])
        );

        let totalResolutionTime = 0;
        let resolvedBugsWithTime = 0;
        let totalResolved = 0;

        bugs.forEach((bug) => {
            statusCounts[bug.status] =
                (statusCounts[bug.status] || 0) + 1;

            severityCounts[bug.severity] =
                (severityCounts[bug.severity] || 0) + 1;

            bug.assignees.forEach((assignee) => {
                if (!assignee) return;

                const developer =
                    assignee.name ||
                    assignee.email ||
                    "Unknown Developer";

                developerWorkload[developer] =
                    (developerWorkload[developer] || 0) + 1;
            });

            if (bug.createdAt) {
                const createdDate = new Date(bug.createdAt);

                const createdKey = `${createdDate.getUTCFullYear()}-${String(
                    createdDate.getUTCMonth() + 1
                ).padStart(2, "0")}`;

                const createdMonth = monthlyMap.get(createdKey);

                if (createdMonth) {
                    createdMonth.created += 1;
                }
            }

            if (bug.status === "resolved") {
                totalResolved += 1;

                if (bug.resolvedAt && bug.createdAt) {
                    const resolutionTime =
                        new Date(bug.resolvedAt).getTime() -
                        new Date(bug.createdAt).getTime();

                    if (resolutionTime >= 0) {
                        totalResolutionTime += resolutionTime;
                        resolvedBugsWithTime += 1;
                    }
                }

                if (bug.resolvedAt) {
                    const resolvedDate = new Date(bug.resolvedAt);

                    const resolvedKey = `${resolvedDate.getUTCFullYear()}-${String(
                        resolvedDate.getUTCMonth() + 1
                    ).padStart(2, "0")}`;

                    const resolvedMonth = monthlyMap.get(resolvedKey);

                    if (resolvedMonth) {
                        resolvedMonth.resolved += 1;
                    }
                }
            }
        });

        const averageResolutionTimeHours =
            resolvedBugsWithTime > 0
                ? Number(
                    (
                        totalResolutionTime /
                        resolvedBugsWithTime /
                        (1000 * 60 * 60)
                    ).toFixed(2)
                )
                : 0;

        return res.json({
            totalBugs: bugs.length,
            uniqueBugs: bugs.length,
            totalReports,
            duplicateReports,
            totalResolved,
            averageResolutionTimeHours,
            statusCounts,
            severityCounts,
            developerWorkload,
            createdOverTime: monthlyStats.map((item) => ({
                month: item.month,
                count: item.created
            })),
            resolvedOverTime: monthlyStats.map((item) => ({
                month: item.month,
                count: item.resolved
            }))
        });
    } catch (error) {
        console.error("Project analytics error:", error);

        return res.status(500).json({
            message: "Failed to fetch project analytics"
        });
    }
};

module.exports = {
    getProjects,
    getProjectById,
    createProject,
    addProjectMember,
    updateProject,
    deleteProject,
    removeProjectMember,
    updateProjectMemberRole,
    transferProjectOwnership,
    leaveProject,
    getProjectAnalytics
};