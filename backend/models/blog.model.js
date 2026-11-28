const mongoose = require("mongoose");

const blogSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },

    likes: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    }],

    body: {
        type: String,
        required: true,
        trim: true
    },

    coverImageURL: String,

    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    coverImagePublicId: {
        type: String,
        default: ""
    }
}, {
    timestamps: true
});

blogSchema.index({ createdAt: -1 });
blogSchema.index({ createdBy: 1, createdAt: -1 });

const Blog = mongoose.model("Blog", blogSchema);
module.exports = Blog;
