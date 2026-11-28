const express = require("express");
const commentRouter = express.Router();
const authMiddleware = require("../middlewares/auth.middleware");
const commentController = require("../controllers/comment.controller");

commentRouter.get("/my-comments",authMiddleware,commentController.getMyComments);
commentRouter.post("/:blogId",authMiddleware,commentController.createComment);
commentRouter.get("/:blogId",authMiddleware,commentController.getAllComments);
commentRouter.delete("/:commentId",authMiddleware,commentController.deleteComment);
commentRouter.put("/:commentId",authMiddleware,commentController.updateComment);
commentRouter.get("/:commentId/replies",authMiddleware,commentController.getReplies);
commentRouter.get("/:commentId/likes",authMiddleware,commentController.getCommentLikes);
commentRouter.post("/:commentId/like",authMiddleware,commentController.toggleCommentLike);
module.exports=commentRouter;