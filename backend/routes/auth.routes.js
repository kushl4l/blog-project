const express=require("express");
const authRouter=express.Router();
const authController=require("../controllers/auth.controller");
const authMiddleware=require("../middlewares/auth.middleware");

authRouter.post("/signup",authController.handleSignUp);
authRouter.post("/login",authController.handleLogIn);
authRouter.get("/me",authMiddleware,authController.getMe);
authRouter.post("/logout",authController.logOut);

module.exports=authRouter;