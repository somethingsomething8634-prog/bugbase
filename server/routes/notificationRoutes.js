const express = require("express");
const router = express.Router();

const {
    getNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification
} = require("../controllers/notificationController");

const verifyToken = require("../middleware/authMiddleware");

router.route("/").get(verifyToken, getNotifications);
router.route("/read-all").patch(verifyToken, markAllAsRead);
router.route("/:id/read").patch(verifyToken, markAsRead);
router.route("/:id").delete(verifyToken, deleteNotification);

module.exports = router;