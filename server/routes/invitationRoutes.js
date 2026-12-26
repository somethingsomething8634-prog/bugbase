const express = require("express");
const router = express.Router();

const {
    getMyInvitations,
    acceptInvitation,
    rejectInvitation
} = require("../controllers/invitationController");

const authMiddleware = require("../middleware/authMiddleware");

router.get("/", authMiddleware, getMyInvitations);

router.patch(
    "/:invitationId/accept",
    authMiddleware,
    acceptInvitation
);

router.patch(
    "/:invitationId/reject",
    authMiddleware,
    rejectInvitation
);

module.exports = router;