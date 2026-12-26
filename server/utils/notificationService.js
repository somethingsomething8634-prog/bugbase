const Notification = require("../models/Notification");

const createNotification = async ({
    recipient,
    sender = null,
    bug = null,
    project = null,
    type,
    message,
    linkTo = null,
    io
}) => {
    try {
        if (!recipient || !type || !message) {
            throw new Error("Recipient, type and message are required");
        }

        const notification = await Notification.create({
            recipient,
            sender,
            bug,
            project,
            type,
            message,
            linkTo
        });

        await notification.populate([
            { path: "sender", select: "name email" },
            { path: "bug", select: "title" },
            { path: "project", select: "name" }
        ]);

        if (io) {
            io.to(`user:${recipient.toString()}`).emit(
                "newNotification",
                notification
            );
        }

        return notification;
    } catch (error) {
        console.error("Create notification error:", error);
        throw error;
    }
};

const createNotifications = async ({
    recipients,
    sender = null,
    bug = null,
    project = null,
    type,
    message,
    linkTo = null,
    io
}) => {
    const uniqueRecipients = [
        ...new Set(
            (recipients || [])
                .filter(Boolean)
                .map((id) => id.toString())
        )
    ];

    const senderId = sender ? sender.toString() : null;

    const filteredRecipients = uniqueRecipients.filter(
        (id) => id !== senderId
    );

    const notifications = await Promise.all(
        filteredRecipients.map((recipient) =>
            createNotification({
                recipient,
                sender,
                bug,
                project,
                type,
                message,
                linkTo,
                io
            })
        )
    );

    return notifications;
};

module.exports = {
    createNotification,
    createNotifications
};