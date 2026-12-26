const express = require("express");
const router = express.Router();

const {
    getBugs,
    getBugById,
    toggleInvestigation,
    createBug,
    updateBug,
    deleteBug,
    checkDuplicateBugs,
    uploadBugAttachment,
    deleteBugAttachment
} = require("../controllers/bugController");

const {
    analyzeStackTrace
} = require("../controllers/stackAnalyzerController");

const authMiddleware = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

router.use(authMiddleware);

router.post("/analyze-stack", analyzeStackTrace);
router.post("/check-duplicate", checkDuplicateBugs);

router.post("/:bugId/investigate", toggleInvestigation);

router.post(
    "/:bugId/attachments",
    upload.single("attachment"),
    uploadBugAttachment
);

router.delete(
    "/:bugId/attachments/:attachmentId",
    deleteBugAttachment
);

router.get("/", getBugs);
router.get("/:bugId", getBugById);

router.post("/", createBug);
router.patch("/:bugId", updateBug);

router.delete("/:bugId", deleteBug);

module.exports = router;