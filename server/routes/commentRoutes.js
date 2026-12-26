const express = require("express");
const router = express.Router();

const {
    getComments,
    createComment,
    deleteComment
} = require("../controllers/commentController");

const authMiddleware = require("../middleware/authMiddleware");

router.get("/bugs/:bugId/comments", authMiddleware, getComments);

router.post("/bugs/:bugId/comments", authMiddleware, createComment);

router.delete("/comments/:commentId", authMiddleware, deleteComment);

module.exports = router;