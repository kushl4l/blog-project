const mongoose = require("mongoose");
const Blog = require("../models/blog.model");
const Comment = require("../models/comment.model");
const cloudinary = require("../config/cloudinary");

const MAX_SEARCH_LENGTH = 150;
const MAX_TITLE_LENGTH = 300;
const MAX_BODY_LENGTH = 100_000;
const MAX_PAGE = 10_000;
const MAX_LIMIT = 50;

function escapeRegex(input = "") {
    return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function createBlog(req, res, next) {
    try {
        const { title, body } = req.body || {};

        if (
            typeof title !== "string" ||
            typeof body !== "string" ||
            !title.trim() ||
            !body.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Title and body are required"
            });
        }

        const trimmedTitle = title.trim();
        const trimmedBody = body.trim();

        if (trimmedTitle.length > MAX_TITLE_LENGTH) {
            return res.status(400).json({
                success: false,
                message: `Title must be ${MAX_TITLE_LENGTH} characters or fewer`
            });
        }

        if (trimmedBody.length > MAX_BODY_LENGTH) {
            return res.status(400).json({
                success: false,
                message: `Essay body must be ${MAX_BODY_LENGTH} characters or fewer`
            });
        }

        const coverImageURL = req.file ? req.file.path : "";
        const coverImagePublicId = req.file ? req.file.filename : "";

        const newBlog = await Blog.create({
            title: trimmedTitle,
            body: trimmedBody,
            coverImageURL,
            createdBy: req.user._id,
            coverImagePublicId
        });

        return res.status(201).json({
            success: true,
            message: "Blog is created",
            newBlog,
            blog: newBlog
        });
    } catch (err) {
        return next(err);
    }
}

async function getAllBlogs(req, res, next) {
    try {
        const parsedPage = Number.parseInt(req.query.page, 10);
        const parsedLimit = Number.parseInt(req.query.limit, 10);

        const page =
            Number.isFinite(parsedPage) && parsedPage > 0
                ? Math.min(parsedPage, MAX_PAGE)
                : 1;
        const limit =
            Number.isFinite(parsedLimit) && parsedLimit > 0
                ? Math.min(parsedLimit, MAX_LIMIT)
                : 10;
        const skip = (page - 1) * limit;

        const { search, author } = req.query;
        const filter = {};

        if (search !== undefined && search !== "") {
            if (typeof search !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid search query"
                });
            }

            const trimmedSearch = search.trim();
            if (trimmedSearch.length > MAX_SEARCH_LENGTH) {
                return res.status(400).json({
                    success: false,
                    message: `Search query must be ${MAX_SEARCH_LENGTH} characters or fewer`
                });
            }

            if (trimmedSearch) {
                const escapedSearch = escapeRegex(trimmedSearch);
                filter.$or = [
                    { title: { $regex: escapedSearch, $options: "i" } },
                    { body: { $regex: escapedSearch, $options: "i" } }
                ];
            }
        }

        if (author !== undefined && author !== "") {
            if (typeof author !== "string" || !mongoose.Types.ObjectId.isValid(author)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid author ID"
                });
            }
            filter.createdBy = author;
        }

        const [blogs, totalBlogs] = await Promise.all([
            Blog.find(filter)
                .sort({ createdAt: -1 })
                .populate("createdBy", "fullName email role")
                .skip(skip)
                .limit(limit),
            Blog.countDocuments(filter)
        ]);

        const totalPages = Math.ceil(totalBlogs / limit);

        return res.status(200).json({
            success: true,
            message: "All blogs fetched successfully",
            currentPage: page,
            totalPages,
            totalBlogs,
            blogs
        });
    } catch (err) {
        return next(err);
    }
}

async function getBlog(req, res, next) {
    try {
        const blogId = req.params.id;
        if (!mongoose.Types.ObjectId.isValid(blogId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid blog ID"
            });
        }

        const blog = await Blog.findById(blogId)
            .populate("createdBy", "fullName email role");

        if (!blog) {
            return res.status(404).json({
                success: false,
                message: "Blog not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Blog fetched successfully",
            blog
        });
    } catch (err) {
        return next(err);
    }
}

async function updateBlog(req, res, next) {
    try {
        const blogId = req.params.id;
        if (!mongoose.Types.ObjectId.isValid(blogId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid blog ID"
            });
        }

        const blog = await Blog.findById(blogId);

        if (!blog) {
            return res.status(404).json({
                success: false,
                message: "Blog not found"
            });
        }

        if (blog.createdBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: "Not authorized to update this blog"
            });
        }

        const { title, body } = req.body || {};
        const updates = {};

        if (title !== undefined) {
            if (typeof title !== "string" || !title.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Title cannot be empty"
                });
            }
            const trimmedTitle = title.trim();
            if (trimmedTitle.length > MAX_TITLE_LENGTH) {
                return res.status(400).json({
                    success: false,
                    message: `Title must be ${MAX_TITLE_LENGTH} characters or fewer`
                });
            }
            updates.title = trimmedTitle;
        }

        if (body !== undefined) {
            if (typeof body !== "string" || !body.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Body cannot be empty"
                });
            }
            const trimmedBody = body.trim();
            if (trimmedBody.length > MAX_BODY_LENGTH) {
                return res.status(400).json({
                    success: false,
                    message: `Essay body must be ${MAX_BODY_LENGTH} characters or fewer`
                });
            }
            updates.body = trimmedBody;
        }

        if (req.file) {
            updates.coverImageURL = req.file.path;
            updates.coverImagePublicId = req.file.filename;
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide something to update"
            });
        }

        const oldImagePublicId = blog.coverImagePublicId;

        const updatedBlog = await Blog.findByIdAndUpdate(
            blogId,
            updates,
            {
                new: true,
                runValidators: true
            }
        ).populate("createdBy", "fullName email role");

        if (req.file && oldImagePublicId) {
            try {
                await cloudinary.uploader.destroy(oldImagePublicId);
            } catch (cloudinaryError) {
                console.error("Failed to delete old Cloudinary image:", cloudinaryError);
            }
        }

        return res.status(200).json({
            success: true,
            message: "Blog updated successfully",
            blog: updatedBlog
        });
    } catch (err) {
        return next(err);
    }
}

async function deleteBlog(req, res, next) {
    try {
        const blogId = req.params.id;
        if (!mongoose.Types.ObjectId.isValid(blogId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid blog ID"
            });
        }

        const blog = await Blog.findById(blogId);

        if (!blog) {
            return res.status(404).json({
                success: false,
                message: "Blog not found"
            });
        }

        if (blog.createdBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: "Not authorized to delete this blog"
            });
        }

        await Blog.findByIdAndDelete(blogId);
        await Comment.deleteMany({ blog: blog._id });

        if (blog.coverImagePublicId) {
            try {
                await cloudinary.uploader.destroy(blog.coverImagePublicId);
            } catch (cloudinaryError) {
                console.error("Failed to delete Cloudinary image:", cloudinaryError);
            }
        }

        return res.status(200).json({
            success: true,
            message: "Blog deleted successfully"
        });
    } catch (err) {
        return next(err);
    }
}

async function getMyBlogs(req, res, next) {
    try {
        const blogs = await Blog.find({
            createdBy: req.user._id
        })
            .populate("createdBy", "fullName email role")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            message: "Blogs fetched successfully",
            count: blogs.length,
            blogs
        });
    } catch (err) {
        return next(err);
    }
}

async function toggleBlogLike(req, res, next) {
    try {
        const blogId = req.params.id;
        if (!mongoose.Types.ObjectId.isValid(blogId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid blog ID"
            });
        }

        const blog = await Blog.findById(blogId);

        if (!blog) {
            return res.status(404).json({
                success: false,
                message: "Blog not found"
            });
        }

        const alreadyLiked = blog.likes.some(
            (userId) => userId.toString() === req.user._id.toString()
        );

        let message;

        if (alreadyLiked) {
            blog.likes = blog.likes.filter(
                (userId) => userId.toString() !== req.user._id.toString()
            );
            message = "Blog unliked successfully";
        } else {
            blog.likes.push(req.user._id);
            message = "Blog liked successfully";
        }

        await blog.save();

        return res.status(200).json({
            success: true,
            message,
            totalLikes: blog.likes.length,
            blog
        });
    } catch (err) {
        return next(err);
    }
}

async function getBlogLikes(req, res, next) {
    try {
        const blogId = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(blogId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid blog ID"
            });
        }

        const blog = await Blog.findById(blogId)
            .select("likes")
            .populate("likes", "fullName email");

        if (!blog) {
            return res.status(404).json({
                success: false,
                message: "Blog not found"
            });
        }

        const likers = (blog.likes || [])
            .filter((likedUser) => likedUser && likedUser._id && likedUser.fullName)
            .map((likedUser) => ({
                _id: likedUser._id,
                fullName: likedUser.fullName,
                email: likedUser.email
            }));

        return res.status(200).json({
            success: true,
            message: "Blog likes fetched successfully",
            totalLikes: likers.length,
            likes: likers
        });
    } catch (err) {
        return next(err);
    }
}

module.exports = {
    createBlog,
    getAllBlogs,
    getBlog,
    updateBlog,
    deleteBlog,
    getMyBlogs,
    toggleBlogLike,
    getBlogLikes
};
