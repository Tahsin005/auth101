import { Router } from "express";
import User from "../models/user.model.js";
import Session from "../models/session.model.js";
import OTP from "../models/otp.model.js";
import { UserRepository } from "../repositories/user.repository.js";
import { SessionRepository } from "../repositories/session.repository.js";
import { OtpRepository } from "../repositories/otp.repository.js";
import { AuthService } from "../services/auth.service.js";
import { AuthHandler } from "../handlers/auth.handler.js";

const userRepository = new UserRepository(User);
const sessionRepository = new SessionRepository(Session);
const otpRepository = new OtpRepository(OTP);
const authService = new AuthService(userRepository, sessionRepository, otpRepository);
const authHandler = new AuthHandler(authService);

const authRouter = Router();

authRouter.post("/register", authHandler.register)
authRouter.post("/login", authHandler.login)
authRouter.get("/get-me", authHandler.getMe)
authRouter.get("/refresh-token", authHandler.refreshToken)
authRouter.get("/logout", authHandler.logout)
authRouter.get("/logout-all", authHandler.logoutAll)
authRouter.get("/verify-email", authHandler.verifyEmail)

export default authRouter;