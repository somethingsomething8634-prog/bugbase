const mongoose = require("mongoose");
const Notification = require("../models/Notification");

const getNotifications = async (req, res) => {
    try {
        const userId = req.user.id || req.user._id;

        const notifications = await Notification.find({
            recipient: userId
        })
            .populate("sender", "name email")
            .populate("bug", "title")
            .populate("project", "name")
            .sort({ createdAt: -1 })
            .limit(30);

        return res.status(200).json(notifications);
    } catch (error) {
        console.error("Get notifications error:", error);

        return res.status(500).json({
            message: "Failed to fetch notifications"
        });
    }
};

const markAsRead = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid notification ID"
            });
        }

        const userId = req.user.id || req.user._id;

        const notification = await Notification.findOne({
            _id: id,
            recipient: userId
        });

        if (!notification) {
            return res.status(404).json({
                message: "Notification not found"
            });
        }

        notification.read = true;
        await notification.save();

        return res.status(200).json(notification);
    } catch (error) {
        console.error("Mark notification read error:", error);

        return res.status(500).json({
            message: "Failed to update notification"
        });
    }
};

const markAllAsRead = async (req, res) => {
    try {
        const userId = req.user.id || req.user._id;

        await Notification.updateMany(
            {
                recipient: userId,
                read: false
            },
            {
                $set: { read: true }
            }
        );

        return res.status(200).json({
            message: "All notifications marked as read"
        });
    } catch (error) {
        console.error("Mark all read error:", error);

        return res.status(500).json({
            message: "Failed to update notifications"
        });
    }
};

const deleteNotification = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid notification ID"
            });
        }

        const userId = req.user.id || req.user._id;

        const notification = await Notification.findOne({
            _id: id,
            recipient: userId
        });

        if (!notification) {
            return res.status(404).json({
                message: "Notification not found"
            });
        }

        await notification.deleteOne();

        return res.status(200).json({
            message: "Notification removed"
        });
    } catch (error) {
        console.error("Delete notification error:", error);

        return res.status(500).json({
            message: "Failed to delete notification"
        });
    }
};

module.exports = {
    getNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification
};