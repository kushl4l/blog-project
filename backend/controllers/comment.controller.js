const mongoose = require("mongoose");
const Comment = require("../models/comment.model");
const Blog = require("../models/blog.model");
const { get } = require("mongoose");

async function createComment(req, res) {
  try {
    const { content, parentComment } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Content is required",
      });
    }

    const blogId = req.params.blogId;

    const blog = await Blog.findById(blogId);

    if (!blog) {
      return res.status(404).json({
        success: false,
        message: "Blog not found",
      });
    }

    if (parentComment) {
      const parent = await Comment.findById(parentComment);
      if (!parent)
        return res.status(404).json({
          success: false,
          message: "Parent comment not found",
        });

      if (parent.blog.toString() !== req.params.blogId) {
        return res.status(400).json({
          success: false,
          message: "Parent comment belongs to a different blog",
        });
      }
    }

    const comment = await Comment.create({
      content: content.trim(),
      blog: blog._id,
      createdBy: req.user._id,
      parentComment: parentComment || null,
    });

    return res.status(201).json({
      success: true,
      message: "Comment created successfully",
      comment,
    });
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid blog ID",
      });
    }

    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
}

async function getAllComments(req, res) {
  try {
    const blogId = req.params.blogId;

    const blog = await Blog.findById(blogId);

    if (!blog) {
      return res.status(404).json({
        success: false,
        message: "Blog not found",
      });
    }

    const comments = await Comment.find({
      blog: blogId,
    })
      .populate("createdBy", "fullName")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: "Comments fetched successfully",
      count: comments.length,
      comments,
    });
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid blog ID",
      });
    }

    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
}

async function deleteCommentAndReplies(commentId) {
    // Find all direct replies
    const replies = await Comment.find({
        parentComment: commentId
    }).select("_id");

    // Recursively delete each reply and its children
    for (const reply of replies) {
        await deleteCommentAndReplies(reply._id);
    }

    // Delete the current comment
    await Comment.findByIdAndDelete(commentId);
}

async function deleteComment(req, res) {
    try {
        const commentId = req.params.commentId;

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

        await deleteCommentAndReplies(commentId);

        return res.status(200).json({
            success: true,
            message: "Comment and all its replies deleted successfully"
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
}

async function updateComment(req, res) {
  try {
    const commentId = req.params.commentId;

    const comment = await Comment.findById(commentId);

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment not found",
      });
    }

    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Content is required",
      });
    }

    if (comment.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to update this comment",
      });
    }

    comment.content = content.trim();
    await comment.save();

    return res.status(200).json({
      success: true,
      message: "Comment updated successfully",
      comment,
    });
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid comment ID",
      });
    }

    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
}

async function getMyComments(req, res) {
  try {
    const comments = await Comment.find({
      createdBy: req.user._id,
    })
      .populate("blog", "title")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: "Comments fetched successfully",
      count: comments.length,
      comments,
    });
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
}


async function getReplies(req, res) {
    try {
        const commentId = req.params.commentId;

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
        if (err.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid comment ID"
            });
        }

        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
}


async function toggleCommentLike(req, res) {
    try {
        const commentId = req.params.commentId;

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
        if (err.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid comment ID"
            });
        }

        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
}

async function getCommentLikes(req, res) {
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
        if (err.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid comment ID"
            });
        }

        return res.status(500).json({
            success: false,
            message: err.message
        });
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
