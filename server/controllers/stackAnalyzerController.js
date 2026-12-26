const mongoose = require("mongoose");

const Bug = require("../models/Bug");
const Project = require("../models/Project");
const { parseStackTrace } = require("../utils/stackParser");
const { findSimilarErrorLogs } = require("../utils/similarity");

const isProjectMember = (project, userId) => {
    const currentUserId = userId.toString();

    const isOwner =
        project.owner?.toString() === currentUserId;

    const isAdmin = (project.roles || []).some(
        item =>
            item.user?.toString() === currentUserId &&
            item.role === "admin"
    );

    const isMember = (project.members || []).some(
        member => member.toString() === currentUserId
    );

    return isOwner || isAdmin || isMember;
};

const analyzeStackTrace = async (req, res) => {
    try {
        const { stackTrace, projectId, currentBugId } = req.body;

        if (
            typeof stackTrace !== "string" ||
            !stackTrace.trim()
        ) {
            return res.status(400).json({
                message: "Stack trace is required for analysis."
            });
        }

        if (stackTrace.length > 50000) {
            return res.status(400).json({
                message:
                    "Stack trace is too large. Maximum allowed length is 50000 characters."
            });
        }

        if (!mongoose.isValidObjectId(projectId)) {
            return res.status(400).json({
                message: "Invalid project ID."
            });
        }

        if (
            currentBugId &&
            !mongoose.isValidObjectId(currentBugId)
        ) {
            return res.status(400).json({
                message: "Invalid bug ID."
            });
        }

        const project = await Project.findById(projectId);

        if (!project) {
            return res.status(404).json({
                message: "Project not found."
            });
        }

        if (!isProjectMember(project, req.user._id)) {
            return res.status(403).json({
                message: "You are not a member of this project."
            });
        }

        const analysisResult = parseStackTrace(
            stackTrace.trim()
        );

        if (!analysisResult) {
            return res.status(400).json({
                message: "Could not analyze the provided stack trace."
            });
        }

        const matchQuery = {
            project: projectId,
            errorLogs: {
                $exists: true,
                $nin: ["", null]
            },
            ...(currentBugId
                ? { _id: { $ne: currentBugId } }
                : {})
        };

        const existingBugs = await Bug.find(matchQuery)
            .select("title status priority _id errorLogs isDuplicate")
            .sort({ createdAt: -1 })
            .limit(100)
            .lean();

        const matchedResults = findSimilarErrorLogs(
            stackTrace.trim(),
            existingBugs
        );

        const historicalMatches = matchedResults.map(
            ({ bug, similarityScore }) => ({
                _id: bug._id,
                title: bug.title,
                status: bug.status,
                priority: bug.priority,
                similarityScore
            })
        );

        return res.status(200).json({
            success: true,
            analysis: analysisResult,
            historicalMatches
        });
    } catch (error) {
        console.error("Stack trace analysis error:", error);

        return res.status(500).json({
            message: "Failed to analyze stack trace."
        });
    }
};

module.exports = {
    analyzeStackTrace
};