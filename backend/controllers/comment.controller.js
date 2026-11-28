const mongoose = require("mongoose");
const Comment = require("../models/comment.model");
const Blog = require("../models/blog.model");

const MAX_COMMENT_LENGTH = 5000;

async function createComment(req, res, next) {
    try {
        const { content, parentComment } = req.body || {};

        if (typeof content !== "string" || !content.trim()) {
            return res.status(400).json({
                success: false,
                message: "Content is required"
            });
        }

        const trimmedContent = content.trim();
        if (trimmedContent.length > MAX_COMMENT_LENGTH) {
            return res.status(400).json({
                success: false,
                message: `Comment must be ${MAX_COMMENT_LENGTH} characters or fewer`
            });
        }

        const blogId = req.params.blogId;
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

        if (parentComment !== undefined && parentComment !== null && parentComment !== "") {
            if (typeof parentComment !== "string" || !mongoose.Types.ObjectId.isValid(parentComment)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid parent comment ID"
                });
            }

            const parent = await Comment.findById(parentComment);
            if (!parent) {
                return res.status(404).json({
                    success: false,
                    message: "Parent comment not found"
                });
            }

            if (parent.blog.toString() !== blogId) {
                return res.status(400).json({
                    success: false,
                    message: "Parent comment belongs to a different blog"
                });
            }
        }

        const comment = await Comment.create({
            content: trimmedContent,
            blog: blog._id,
            createdBy: req.user._id,
            parentComment: parentComment || null
        });

        return res.status(201).json({
            success: true,
            message: "Comment created successfully",
            comment
        });
    } catch (err) {
        return next(err);
    }
}

async function getAllComments(req, res, next) {
    try {
        const blogId = req.params.blogId;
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

        const comments = await Comment.find({
            blog: blogId
        })
            .populate("createdBy", "fullName")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            message: "Comments fetched successfully",
            count: comments.length,
            comments
        });
    } catch (err) {
        return next(err);
    }
}

async function deleteCommentAndReplies(rootCommentId) {
    const idsToDelete = [rootCommentId];
    let frontier = [rootCommentId];

    while (frontier.length > 0) {
        const children = await Comment.find({
            parentComment: { $in: frontier }
        }).select("_id");

        if (children.length === 0) break;

        frontier = children.map((child) => child._id);
        idsToDelete.push(...frontier);
    }

    await Comment.deleteMany({ _id: { $in: idsToDelete } });
}

async function deleteComment(req, res, next) {
    try {
        const commentId = req.params.commentId;
        if (!mongoose.Types.ObjectId.isValid(commentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid comment ID"
            });
        }

        const comment = await Comment.findById(commentId);

        if (!comment) {
            return res.status(404).json({
                success: false,
                message: "Comment not found"
            });
        }

        if (comment.createdBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: "You are not allowed to delete this comment"
            });
        }

        await deleteCommentAndReplies(comment._id);

        return res.status(200).json({
            success: true,
            message: "Comment and all its replies deleted successfully"
        });
    } catch (err) {
        return next(err);
    }
}

async function updateComment(req, res, next) {
    try {
        const commentId = req.params.commentId;
        if (!mongoose.Types.ObjectId.isValid(commentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid comment ID"
            });
        }

        const comment = await Comment.findById(commentId);

        if (!comment) {
            return res.status(404).json({
                success: false,
                message: "Comment not found"
            });
        }

        const { content } = req.body || {};

        if (typeof content !== "string" || !content.trim()) {
            return res.status(400).json({
                success: false,
                message: "Content is required"
            });
        }

        const trimmedContent = content.trim();
        if (trimmedContent.length > MAX_COMMENT_LENGTH) {
            return res.status(400).json({
                success: false,
                message: `Comment must be ${MAX_COMMENT_LENGTH} characters or fewer`
            });
        }

        if (comment.createdBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: "You are not allowed to update this comment"
            });
        }

        comment.content = trimmedContent;
        await comment.save();

        return res.status(200).json({
            success: true,
            message: "Comment updated successfully",
            comment
        });
    } catch (err) {
        return next(err);
    }
}

async function getMyComments(req, res, next) {
    try {
        const comments = await Comment.find({
            createdBy: req.user._id
        })
            .populate("blog", "title")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            message: "Comments fetched successfully",
            count: comments.length,
            comments
        });
    } catch (err) {
        return next(err);
    }
}

async function getReplies(req, res, next) {
    try {
        const commentId = req.params.commentId;
        if (!mongoose.Types.ObjectId.isValid(commentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid comment ID"
            });
        }

        const parent = await Comment.findById(commentId);

        if (!parent) {
            return res.status(404).json({
                success: false,
                message: "Comment not found"
            });
        }

        const replies = await Comment.find({
            parentComment: commentId
        })
            .populate("createdBy", "fullName")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            message: "Replies fetched successfully",
            count: replies.length,
            replies
        });
    } catch (err) {
        return next(err);
    }
}

async function toggleCommentLike(req, res, next) {
    try {
        const commentId = req.params.commentId;
        if (!mongoose.Types.ObjectId.isValid(commentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid comment ID"
            });
        }

        const comment = await Comment.findById(commentId);

        if (!comment) {
            return res.status(404).json({
                success: false,
                message: "Comment not found"
            });
        }

        const alreadyLiked = comment.likes.some(
            (userId) => userId.toString() === req.user._id.toString()
        );

        let message;

        if (alreadyLiked) {
            comment.likes = comment.likes.filter(
                (userId) => userId.toString() !== req.user._id.toString()
            );
            message = "Comment unliked successfully";
        } else {
            comment.likes.push(req.user._id);
            message = "Comment liked successfully";
        }

        await comment.save();

        return res.status(200).json({
            success: true,
            message,
            liked: !alreadyLiked,
            totalLikes: comment.likes.length,
            comment
        });
    } catch (err) {
        return next(err);
    }
}

async function getCommentLikes(req, res, next) {
    try {
        const commentId = req.params.commentId;

        if (!mongoose.Types.ObjectId.isValid(commentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid comment ID"
            });
        }

        const comment = await Comment.findById(commentId)
            .select("likes")
            .populate("likes", "fullName email");

        if (!comment) {
            return res.status(404).json({
                success: false,
                message: "Comment not found"
            });
        }

        const likers = (comment.likes || [])
            .filter((likedUser) => likedUser && likedUser._id && likedUser.fullName)
            .map((likedUser) => ({
                _id: likedUser._id,
                fullName: likedUser.fullName,
                email: likedUser.email
            }));

        return res.status(200).json({
            success: true,
            message: "Comment likes fetched successfully",
            totalLikes: likers.length,
            likes: likers
        });
    } catch (err) {
        return next(err);
    }
}

module.exports = {
    createComment,
    getAllComments,
    deleteComment,
    updateComment,
    getMyComments,
    getReplies,
    toggleCommentLike,
    getCommentLikes
};
