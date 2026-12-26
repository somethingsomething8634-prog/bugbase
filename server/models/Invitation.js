const mongoose = require("mongoose");

const invitationSchema = new mongoose.Schema(
    {
        project: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Project",
            required: true
        },
        invitedUser: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        invitedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        status: {
            type: String,
            enum: ["pending", "accepted", "rejected", "expired"],
            default: "pending",
            required: true
        },
        expiresAt: {
            type: Date,
            required: true
        }
    },
    {
        timestamps: true
    }
);

invitationSchema.index(
    { project: 1, invitedUser: 1 },
    {
        unique: true,
        partialFilterExpression: {
            status: "pending"
        }
    }
);

const Invitation = mongoose.model("Invitation", invitationSchema);

module.exports = Invitation;