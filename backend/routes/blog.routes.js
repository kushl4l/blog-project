const express = require("express");
const blogRouter = express.Router();
const authMiddleware = require("../middlewares/auth.middleware");
const upload = require("../middlewares/upload.middleware");
const { writeLimiter } = require("../middlewares/rateLimit.middleware");
const blogController = require("../controllers/blog.controller");

blogRouter.post("/create", authMiddleware, writeLimiter, upload.single("coverImage"), blogController.createBlog);
blogRouter.get("/", authMiddleware, blogController.getAllBlogs);
blogRouter.get("/my-blogs", authMiddleware, blogController.getMyBlogs);
blogRouter.get("/:id", authMiddleware, blogController.getBlog);
blogRouter.put("/:id", authMiddleware, writeLimiter, upload.single("coverImage"), blogController.updateBlog);
blogRouter.delete("/:id", authMiddleware, writeLimiter, blogController.deleteBlog);
blogRouter.get("/:id/likes", authMiddleware, blogController.getBlogLikes);
blogRouter.post("/:id/like", authMiddleware, writeLimiter, blogController.toggleBlogLike);

module.exports = blogRouter;
