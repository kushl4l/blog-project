const express = require("express");
const commentRouter = express.Router();
const authMiddleware = require("../middlewares/auth.middleware");
const { writeLimiter } = require("../middlewares/rateLimit.middleware");
const commentController = require("../controllers/comment.controller");

commentRouter.get("/my-comments", authMiddleware, commentController.getMyComments);
commentRouter.post("/:blogId", authMiddleware, writeLimiter, commentController.createComment);
commentRouter.get("/:blogId", authMiddleware, commentController.getAllComments);
commentRouter.delete("/:commentId", authMiddleware, writeLimiter, commentController.deleteComment);
commentRouter.put("/:commentId", authMiddleware, writeLimiter, commentController.updateComment);
commentRouter.get("/:commentId/replies", authMiddleware, commentController.getReplies);
commentRouter.get("/:commentId/likes", authMiddleware, commentController.getCommentLikes);
commentRouter.post("/:commentId/like", authMiddleware, writeLimiter, commentController.toggleCommentLike);

module.exports = commentRouter;
