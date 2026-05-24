import jwt from "jsonwebtoken";
import config from "../config/config.js";

function verifyAccessToken(req) {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
        const err = new Error("Access token not found");
        err.status = 401;
        throw err;
    }
    return jwt.verify(token, config.JWT_SECRET);
}

export class AuthHandler {
    constructor(authService) {
        this.authService = authService;
    }

    register = async (req, res) => {
        try {
            const user = await this.authService.registerUser(req.body);
            return res.status(201).json({
                message: "User registered successfully",
                user: { username: user.username, email: user.email, verified: user.verified },
            });
        } catch (err) {
            console.error("[register]", err);
            const status = err.status || 500;
            return res.status(status).json({ message: err.message || "Something went wrong during registration" });
        }
    };

    login = async (req, res) => {
        try {
            const { email, password } = req.body;
            const ip = req.ip;
            const userAgent = req.headers["user-agent"];

            const { user, accessToken, refreshToken } = await this.authService.loginUser({ email, password, ip, userAgent });

            res.cookie("refreshToken", refreshToken, {
                httpOnly: true,
                secure: true,
                sameSite: "strict",
                maxAge: 7 * 24 * 60 * 60 * 1000,
            });

            return res.status(200).json({
                message: "Logged in successfully",
                user: { username: user.username, email: user.email },
                accessToken,
            });
        } catch (err) {
            console.error("[login]", err);
            const status = err.status || 500;
            return res.status(status).json({ message: err.message || "Something went wrong during login" });
        }
    };

    getMe = async (req, res) => {
        try {
            const decoded = verifyAccessToken(req);
            const user = await this.authService.getUserDetails(decoded);

            return res.status(200).json({
                message: "User fetched successfully",
                user: { username: user.username, email: user.email },
            });
        } catch (err) {
            console.error("[getMe]", err);
            const status = err.status || ((err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") ? 401 : 500);
            return res.status(status).json({ message: err.message || "Unauthorized" });
        }
    };

    refreshToken = async (req, res) => {
        try {
            const currentRefreshToken = req.cookies.refreshToken;
            const { accessToken, newRefreshToken } = await this.authService.refreshTokens(currentRefreshToken);

            res.cookie("refreshToken", newRefreshToken, {
                httpOnly: true,
                secure: true,
                sameSite: "strict",
                maxAge: 7 * 24 * 60 * 60 * 1000,
            });

            return res.status(200).json({ message: "Access token refreshed successfully", accessToken });
        } catch (err) {
            console.error("[refreshToken]", err);
            const status = err.status || ((err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") ? 401 : 500);
            return res.status(status).json({ message: err.message || "Could not refresh token" });
        }
    };

    logout = async (req, res) => {
        try {
            await this.authService.logoutUser(req.cookies.refreshToken);
            res.clearCookie("refreshToken");
            return res.status(200).json({ message: "Logged out successfully" });
        } catch (err) {
            console.error("[logout]", err);
            const status = err.status || 500;
            return res.status(status).json({ message: err.message || "Something went wrong during logout" });
        }
    };

    logoutAll = async (req, res) => {
        try {
            await this.authService.logoutUserFromAllDevices(req.cookies.refreshToken);
            res.clearCookie("refreshToken");
            return res.status(200).json({ message: "Logged out from all devices successfully" });
        } catch (err) {
            console.error("[logoutAll]", err);
            const status = err.status || ((err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") ? 401 : 500);
            return res.status(status).json({ message: err.message || "Could not log out from all devices" });
        }
    };

    verifyEmail = async (req, res) => {
        try {
            const { otp, email } = req.body;
            const user = await this.authService.verifyUserEmail(email, otp);

            return res.status(200).json({
                message: "Email verified successfully",
                user: { username: user.username, email: user.email, verified: user.verified },
            });
        } catch (err) {
            console.error("[verifyEmail]", err);
            const status = err.status || 500;
            return res.status(status).json({ message: err.message || "Something went wrong during email verification" });
        }
    };
}
