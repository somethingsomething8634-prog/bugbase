const express = require("express");
const router = express.Router();

const {
    getProjects,
    getProjectById,
    createProject,
    updateProject,
    deleteProject,
    removeProjectMember,
    updateProjectMemberRole,
    transferProjectOwnership,
    leaveProject,
    getProjectAnalytics
} = require("../controllers/projectController");

const {
    sendInvitation
} = require("../controllers/invitationController");

const authMiddleware = require("../middleware/authMiddleware");

router.use(authMiddleware);

router.get("/:projectId/analytics", getProjectAnalytics);

router.get("/", getProjects);
router.post("/", createProject);
router.get("/:projectId", getProjectById);
router.patch("/:projectId", updateProject);
router.delete("/:projectId", deleteProject);

router.delete(
    "/:projectId/members/:userId",
    removeProjectMember
);

router.patch(
    "/:projectId/members/:userId/role",
    updateProjectMemberRole
);

router.post(
    "/:projectId/invitations",
    sendInvitation
);

router.patch(
    "/:projectId/transfer-ownership",
    transferProjectOwnership
);

router.delete("/:projectId/leave", leaveProject);

module.exports = router;