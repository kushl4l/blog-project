const express=require("express");
const app=express();
const cookieParser=require("cookie-parser");

app.use(express.json());
app.use(cookieParser());

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Blog API is running"
    });
});


const authRouter=require("./routes/auth.routes");
const blogRouter=require("./routes/blog.routes");
const commentRouter=require("./routes/comment.routes");
app.use("/user",authRouter);
app.use("/blog",blogRouter);
app.use("/comment",commentRouter);

module.exports=app;