const mongoose = require("mongoose");

const ownershipHistorySchema = new mongoose.Schema(
    {
        previousOwner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        newOwner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        transferredAt: {
            type: Date,
            default: Date.now
        }
    },
    {
        _id: false
    }
);

const projectSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        description: {
            type: String,
            trim: true,
            default: ""
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        members: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User"
            }
        ],
        roles: [
            {
                user: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "User",
                    required: true
                },
                role: {
                    type: String,
                    enum: ["admin", "member"],
                    default: "member",
                    required: true
                }
            }
        ],
        ownershipHistory: {
            type: [ownershipHistorySchema],
            default: []
        }
    },
    {
        timestamps: true
    }
);

const Project = mongoose.model("Project", projectSchema);

module.exports = Project;