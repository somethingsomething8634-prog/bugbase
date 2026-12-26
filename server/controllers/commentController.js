const mongoose = require("mongoose");

const Comment = require("../models/Comment");
const Bug = require("../models/Bug");
const Project = require("../models/Project");

const {
    createNotifications
} = require("../utils/notificationService");

const toIdString = (value) => {
    if (!value) return "";
    return (value._id || value).toString();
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

const isProjectMember = (project, userId) =>
    isProjectOwner(project, userId) ||
    isProjectAdmin(project, userId) ||
    (
        Array.isArray(project?.members) &&
        project.members.some(
            (member) => toIdString(member) === toIdString(userId)
        )
    );

const sendCommentNotification = async (req, data) => {
    try {
        await createNotifications({
            ...data,
            sender: req.user._id,
            io: req.app.get("io")
        });
    } catch (error) {
        console.error("Comment notification error:", error);
    }
};

const getComments = async (req, res) => {
    try {
        const { bugId } = req.params;

        if (!mongoose.isValidObjectId(bugId)) {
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

        const comments = await Comment.find({ bug: bugId })
            .populate("author", "name email")
            .sort({ createdAt: 1 });

        return res.status(200).json(comments);
    } catch (error) {
        console.error("Get comments error:", error);

        return res.status(500).json({
            message: "Failed to fetch comments"
        });
    }
};

const createComment = async (req, res) => {
    try {
        const { bugId } = req.params;
        const { message } = req.body;

        if (!mongoose.isValidObjectId(bugId)) {
            return res.status(400).json({
                message: "Invalid bug ID"
            });
        }

        if (
            typeof message !== "string" ||
            !message.trim()
        ) {
            return res.status(400).json({
                message: "Comment message is required"
            });
        }

        const bug = await Bug.findById(bugId);

        if (!bug) {
            return res.status(404).json({
                message: "Bug not found"
            });
        }

        const project = await Project.findById(bug.project);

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

        const comment = await Comment.create({
            message: message.trim(),
            bug: bugId,
            author: req.user._id
        });

        await comment.populate("author", "name email");

        const io = req.app.get("io");

        if (io) {
            io.to(`project:${project._id.toString()}`).emit(
                "comment-created",
                {
                    comment,
                    bugId: bugId.toString(),
                    projectId: project._id.toString()
                }
            );
        }

        const notificationRecipients = [
            bug.createdBy,
            ...(bug.assignees || [])
        ];

        const authorName = comment.author?.name || "Someone";

        await sendCommentNotification(req, {
            recipients: notificationRecipients,
            bug: bug._id,
            project: project._id,
            type: "comment_added",
            message: `${authorName} commented on "${bug.title}".`
        });

        return res.status(201).json({
            message: "Comment added successfully",
            comment
        });
    } catch (error) {
        console.error("Create comment error:", error);

        return res.status(500).json({
            message: "Failed to create comment"
        });
    }
};

const deleteComment = async (req, res) => {
    try {
        const { commentId } = req.params;

        if (!mongoose.isValidObjectId(commentId)) {
            return res.status(400).json({
                message: "Invalid comment ID"
            });
        }

        const comment = await Comment.findById(commentId);

        if (!comment) {
            return res.status(404).json({
                message: "Comment not found"
            });
        }

        const bug = await Bug.findById(comment.bug);

        if (!bug) {
            return res.status(404).json({
                message: "Bug not found"
            });
        }

        const project = await Project.findById(bug.project);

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

        const isProjectManagerUser =
            isProjectOwner(project, req.user._id) ||
            isProjectAdmin(project, req.user._id);

        const isIssueCreator =
            toIdString(bug.createdBy) === toIdString(req.user._id);

        const isCommentAuthor =
            toIdString(comment.author) === toIdString(req.user._id);

        if (
            !isProjectManagerUser &&
            !isIssueCreator &&
            !isCommentAuthor
        ) {
            return res.status(403).json({
                message:
                    "You can only delete your own comments unless you are the Issue Creator, Project Owner, or Admin."
            });
        }

        await comment.deleteOne();

        const io = req.app.get("io");

        if (io) {
            io.to(`project:${project._id.toString()}`).emit(
                "comment-deleted",
                {
                    commentId: commentId.toString(),
                    bugId: bug._id.toString(),
                    projectId: project._id.toString()
                }
            );
        }

        return res.status(200).json({
            message: "Comment deleted successfully"
        });
    } catch (error) {
        console.error("Delete comment error:", error);

        return res.status(500).json({
            message: "Failed to delete comment"
        });
    }
};

module.exports = {
    getComments,
    createComment,
    deleteComment
};