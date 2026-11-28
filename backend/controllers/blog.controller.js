const mongoose = require("mongoose");
const { get } = require("mongoose");
const Blog=require("../models/blog.model");
const User = require("../models/user.model");
const cloudinary = require("../config/cloudinary");

async function createBlog(req,res) {
    try{
    const { title, body } = req.body;
        if (!title?.trim() || !body?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Title and body are required"
            });
        }

        const coverImageURL = req.file ? req.file.path : "";
        const coverImagePublicId = req.file ? req.file.filename : "";

    const newBlog=await Blog.create({
        title,
        body,
        coverImageURL,
        createdBy: req.user._id,
        coverImagePublicId
    });

    res.status(201).json({
        message:"Blog is created",
        newBlog
    })
    } catch(err){
        
                return res.status(500).json({
            success: false,
            message: err.message
                });
        
    }

}

async function getAllBlogs(req,res) {
    try{
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;
        const skip = (page-1) * limit;
        const search = req.query.search;
        const author = req.query.author;

      const filter = {};

        if (search) {
            filter.$or = [
                { title: { $regex: search, $options: "i" } },
                { body: { $regex: search, $options: "i" } }
            ];
        }

        if(author){
            filter.createdBy=author;
        }

        const blogs = await Blog.find(filter)
            .sort({ createdAt: -1 })
            .populate("createdBy")
            .skip(skip)
            .limit(limit);

        const totalBlogs = await Blog.countDocuments(filter);
        const totalPages = Math.ceil(totalBlogs / limit);

        return res.status(200).json({
            success: true,
            message: "All blogs fetched successfully",
            currentPage: page,
            totalPages,
            totalBlogs,
            blogs
        });


    } catch(err){
             return res.status(500).json({
                success: false,
                message: err.message
            });
    }
    
}

async function getBlog(req, res) {
    try {
        const blog = await Blog.findById(req.params.id)
            .populate("createdBy", "fullName email");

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
        if (err.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid blog ID"
            });
        }

        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
}



async function updateBlog(req, res) {
    try {
        const blog = await Blog.findById(req.params.id);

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

        const { title, body } = req.body;

        const updates = {};

        if (title !== undefined) updates.title = title;
        if (body !== undefined) updates.body = body;

        // If a new image is uploaded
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

        // Save the old image's public ID
        const oldImagePublicId = blog.coverImagePublicId;

        const updatedBlog = await Blog.findByIdAndUpdate(
            req.params.id,
            updates,
            {
                new: true,
                runValidators: true
            }
        );

        // Delete old image only after successful database update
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
        if (err.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid blog ID"
            });
        }

        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
}

async function deleteBlog(req, res) {
    try {
        const blog = await Blog.findById(req.params.id);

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

        // Delete blog from MongoDB
        await Blog.findByIdAndDelete(req.params.id);

        // Delete cover image from Cloudinary, if one exists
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
        if (err.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid blog ID"
            });
        }

        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
}

async function getMyBlogs(req, res) {
    try {
        const blogs = await Blog.find({
            createdBy: req.user._id
        });

        return res.status(200).json({
            success: true,
            message: "Blogs fetched successfully",
            count: blogs.length,
            blogs
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
}


async function toggleBlogLike(req, res) {
    try {
        const blogId = req.params.id;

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
        if (err.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid blog ID"
            });
        }

        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
}

async function getBlogLikes(req, res) {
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
        if (err.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid blog ID"
            });
        }

        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
}


module.exports={
    createBlog,
    getAllBlogs,
    getBlog,
    updateBlog,
    deleteBlog,
    getMyBlogs,
    toggleBlogLike,
    getBlogLikes
}