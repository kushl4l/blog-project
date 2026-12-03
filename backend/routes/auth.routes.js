const express = require("express");
const authRouter = express.Router();
const authController = require("../controllers/auth.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const { authLimiter } = require("../middlewares/rateLimit.middleware");

authRouter.post("/signup", authLimiter, authController.handleSignUp);
authRouter.post("/login", authLimiter, authController.handleLogIn);
authRouter.get("/me", authMiddleware, authController.getMe);
authRouter.post("/logout", authController.logOut);

module.exports = authRouter;
