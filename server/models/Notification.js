const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
    {
        recipient: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        bug: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Bug",
            default: null
        },
        project: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Project",
            default: null
        },
        type: {
            type: String,
            required: true
        },
        message: {
            type: String,
            required: true
        },
        linkTo: {
            type: String,
            default: null
        },
        read: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

notificationSchema.index({
    recipient: 1,
    createdAt: -1
});

notificationSchema.index({
    recipient: 1,
    read: 1
});

const Notification = mongoose.model(
    "Notification",
    notificationSchema
);

module.exports = Notification;