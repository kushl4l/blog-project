const USER = require("../models/user.model");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { getCookieOptions } = require("../utils/security");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_BCRYPT_BYTES = 72;

async function handleSignUp(req, res, next) {
    try {
        const { fullName, email, password } = req.body || {};

        if (
            typeof fullName !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !fullName.trim() ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Provide complete details"
            });
        }

        const trimmedName = fullName.trim();
        if (trimmedName.length < 2) {
            return res.status(400).json({
                success: false,
                message: "Full name must be at least 2 characters"
            });
        }
        if (trimmedName.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Full name must be 100 characters or fewer"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        if (normalizedEmail.length > 254 || !EMAIL_REGEX.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Provide a valid email address"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 6 characters"
            });
        }
        if (Buffer.byteLength(password, "utf8") > MAX_BCRYPT_BYTES) {
            return res.status(400).json({
                success: false,
                message: `Password must be ${MAX_BCRYPT_BYTES} bytes or fewer`
            });
        }

        const emailAlreadyExists = await USER.findOne({ email: normalizedEmail });
        if (emailAlreadyExists) {
            return res.status(400).json({
                success: false,
                message: "Email is already used"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = await USER.create({
            fullName: trimmedName,
            email: normalizedEmail,
            password: hashedPassword
        });

        return res.status(200).json({
            success: true,
            message: "User created successfully",
            user: {
                fullName: newUser.fullName,
                email: newUser.email,
                role: newUser.role
            }
        });
    } catch (err) {
        if (err.code === 11000) {
            return res.status(400).json({
                success: false,
                message: "Email is already used"
            });
        }
        return next(err);
    }
}

async function handleLogIn(req, res, next) {
    try {
        const { email, password } = req.body || {};

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Provide complete details"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        if (normalizedEmail.length > 254 || !EMAIL_REGEX.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Provide a valid email address"
            });
        }

        if (Buffer.byteLength(password, "utf8") > MAX_BCRYPT_BYTES) {
            return res.status(400).json({
                success: false,
                message: "Invalid password"
            });
        }

        const oldUser = await USER.findOne({ email: normalizedEmail });
        if (!oldUser) {
            return res.status(400).json({
                success: false,
                message: "Email is not registered"
            });
        }

        const isMatch = await bcrypt.compare(password, oldUser.password);
        if (!isMatch) {
            return res.status(400).json({
                success: false,
                message: "Invalid password"
            });
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is not configured");
        }

        const token = jwt.sign(
            { userId: oldUser._id },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        res.cookie("token", token, getCookieOptions(true));

        return res.status(200).json({
            success: true,
            message: "User logged in successfully",
            user: {
                fullName: oldUser.fullName,
                email: oldUser.email,
                role: oldUser.role
            }
        });
    } catch (err) {
        return next(err);
    }
}

async function getMe(req, res, next) {
    try {
        const user = await USER.findById(req.user._id).select("-password");
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            user
        });
    } catch (err) {
        return next(err);
    }
}

async function logOut(req, res) {
    res.clearCookie("token", getCookieOptions(false));

    return res.status(200).json({
        success: true,
        message: "Logged out successfully"
    });
}

module.exports = {
    handleSignUp,
    handleLogIn,
    getMe,
    logOut
};
