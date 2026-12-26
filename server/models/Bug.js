const mongoose = require("mongoose");

const activityChangeSchema = new mongoose.Schema(
    {
        field: {
            type: String,
            required: true
        },
        oldValue: {
            type: mongoose.Schema.Types.Mixed,
            default: null
        },
        newValue: {
            type: mongoose.Schema.Types.Mixed,
            default: null
        }
    },
    { _id: false }
);

const activitySchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    action: {
        type: String,
        required: true
    },
    changes: {
        type: [activityChangeSchema],
        default: []
    },
    relatedBug: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Bug",
        default: null
    },
    relatedBugTitle: {
        type: String,
        default: ""
    },
    attachmentName: {
        type: String,
        default: ""
    },
    timestamp: {
        type: Date,
        default: Date.now
    }
});

const attachmentSchema = new mongoose.Schema({
    url: {
        type: String,
        required: true
    },
    publicId: {
        type: String,
        required: true
    },
    originalName: {
        type: String,
        default: ""
    },
    uploadedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    uploadedAt: {
        type: Date,
        default: Date.now
    }
});

const bugSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },
        titleUpdatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        description: {
            type: String,
            trim: true,
            default: ""
        },
        descriptionUpdatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        reproductionSteps: {
            type: String,
            default: ""
        },
        reproductionStepsUpdatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        expectedBehavior: {
            type: String,
            default: ""
        },
        expectedBehaviorUpdatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        actualBehavior: {
            type: String,
            default: ""
        },
        actualBehaviorUpdatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        environment: {
            type: String,
            default: ""
        },
        environmentUpdatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        errorLogs: {
            type: String,
            default: ""
        },
        errorLogsUpdatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        investigationNotes: {
            type: String,
            default: ""
        },
        investigationNotesUpdatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        resolutionNotes: {
            type: String,
            default: ""
        },
        resolutionNotesUpdatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        status: {
            type: String,
            enum: [
                "open",
                "investigating",
                "in-progress",
                "fixed",
                "verifying",
                "resolved"
            ],
            default: "open"
        },
        priority: {
            type: String,
            enum: ["low", "medium", "high", "urgent"],
            required: true
        },
        severity: {
            type: String,
            enum: ["low", "medium", "high", "critical"],
            default: "medium"
        },
        dueDate: {
            type: Date,
            default: null
        },
        project: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Project",
            required: true
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        assignees: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User"
            }
        ],
        investigators: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User"
            }
        ],
        isDuplicate: {
            type: Boolean,
            default: false
        },
        duplicateOf: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Bug",
            default: null
        },
        attachments: {
            type: [attachmentSchema],
            default: []
        },
        version: {
            type: Number,
            default: 1
        },
        activityLog: {
            type: [activitySchema],
            default: []
        },
        resolvedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true,
        optimisticConcurrency: true
    }
);

const Bug = mongoose.model("Bug", bugSchema);

module.exports = Bug;