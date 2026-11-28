const express = require("express");
const blogRouter = express.Router();
const blogController = require("../controllers/blog.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const upload = require("../middlewares/upload.middleware");

blogRouter.post("/create",authMiddleware,upload.single("coverImage"),blogController.createBlog);
blogRouter.get("/",authMiddleware,blogController.getAllBlogs);
blogRouter.get("/my-blogs",authMiddleware,blogController.getMyBlogs);
blogRouter.get("/:id",authMiddleware,blogController.getBlog);
blogRouter.put("/:id",authMiddleware,upload.single("coverImage"),blogController.updateBlog);
blogRouter.delete("/:id",authMiddleware,blogController.deleteBlog);
blogRouter.get("/:id/likes",authMiddleware,blogController.getBlogLikes);
blogRouter.post("/:id/like",authMiddleware,blogController.toggleBlogLike);


module.exports=blogRouter;