import crypto from "crypto";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import config from "../config/config.js";
import { sendEmail } from "../services/email.service.js";
import { generateOtp, getOtpHtml } from "../utils/utils.js";

const SALT_ROUNDS = 12;

export class AuthService {
    constructor(userRepository, sessionRepository, otpRepository) {
        this.userRepository = userRepository;
        this.sessionRepository = sessionRepository;
        this.otpRepository = otpRepository;
    }

    async registerUser({ username, email, password }) {
        const isAlreadyRegistered = await this.userRepository.findByUsernameOrEmail(username, email);
        if (isAlreadyRegistered) {
            throw { status: 409, message: "Username or email already exists" };
        }

        const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
        const user = await this.userRepository.create({ username, email, password: hashedPassword });

        const otp = generateOtp();
        const html = getOtpHtml(otp);
        const otpHash = crypto.createHash("sha256").update(otp).digest("hex");

        await this.otpRepository.createOtp({ email, user: user._id, otpHash });
        await sendEmail(email, "OTP Verification", `Your OTP code is ${otp}`, html);

        return user;
    }

    async loginUser({ email, password, ip, userAgent }) {
        const user = await this.userRepository.findByEmail(email);
        if (!user || !user.verified) {
            throw { status: 401, message: !user ? "Invalid email or password" : "Email not verified" };
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            throw { status: 401, message: "Invalid email or password" };
        }

        const refreshToken = jwt.sign({ id: user._id }, config.JWT_SECRET, { expiresIn: "7d" });
        const refreshTokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");

        const session = await this.sessionRepository.createSession({
            user: user._id,
            refreshTokenHash,
            ip,
            userAgent,
        });

        const accessToken = jwt.sign({ id: user._id, sessionId: session._id }, config.JWT_SECRET, { expiresIn: "15m" });

        return { user, accessToken, refreshToken };
    }

    async getUserDetails(decodedAuth) {
        const user = await this.userRepository.findById(decodedAuth.id);
        if (!user) {
            throw { status: 404, message: "User not found" };
        }
        return user;
    }

    async refreshTokens(refreshToken) {
        if (!refreshToken) throw { status: 401, message: "Refresh token not found" };

        const decoded = jwt.verify(refreshToken, config.JWT_SECRET);
        const refreshTokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");

        const session = await this.sessionRepository.findActiveSession(refreshTokenHash);
        if (!session) throw { status: 401, message: "Invalid refresh token" };

        const newRefreshToken = jwt.sign({ id: decoded.id }, config.JWT_SECRET, { expiresIn: "7d" });
        const newRefreshTokenHash = crypto.createHash("sha256").update(newRefreshToken).digest("hex");

        const accessToken = jwt.sign({ id: decoded.id, sessionId: session._id }, config.JWT_SECRET, { expiresIn: "15m" });
        
        await this.sessionRepository.updateSessionRefreshToken(session, newRefreshTokenHash);

        return { accessToken, newRefreshToken };
    }

    async logoutUser(refreshToken) {
        if (!refreshToken) throw { status: 400, message: "Refresh token not found" };

        const refreshTokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");
        const session = await this.sessionRepository.findActiveSession(refreshTokenHash);

        if (!session) throw { status: 400, message: "Invalid refresh token" };

        await this.sessionRepository.revokeSession(session);
    }

    async logoutUserFromAllDevices(refreshToken) {
        if (!refreshToken) throw { status: 400, message: "Refresh token not found" };

        const decoded = jwt.verify(refreshToken, config.JWT_SECRET);
        await this.sessionRepository.revokeUserSessions(decoded.id);
    }

    async verifyUserEmail(email, otp) {
        const otpHash = crypto.createHash("sha256").update(otp).digest("hex");
        const otpDoc = await this.otpRepository.findOtp(email, otpHash);

        if (!otpDoc) throw { status: 400, message: "Invalid OTP" };

        const user = await this.userRepository.verifyUser(otpDoc.user);
        await this.otpRepository.deleteUserOtps(otpDoc.user);

        return user;
    }
}
