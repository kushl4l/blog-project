const mongoose=require("mongoose");

const blogSchema = new mongoose.Schema({
    title:{
        type:String,
        required:true
    },

    likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
        }],

    body:{
        type:String,
        required:true
    },
    
    coverImageURL: String,

    createdBy:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true
    },

    coverImagePublicId: {
    type: String,
    default: ""
}
    
},{
    timestamps:true
});

const Blog = mongoose.model("Blog",blogSchema);
module.exports=Blog;