// modules/authorization/authorization.routes.js
import express from "express";
import * as authController from "./authorization.controller.js";
import { authMiddleware } from "../../middlewares/auth.middleware.js";

const router = express.Router();

// Public routes (no authentication required)
router.post("/login", authController.login);
router.post("/logout", authMiddleware, authController.logout);

// Protected routes (authentication required)
// Token + Role check needed
router.get("/me", authMiddleware, authController.getCurrentUser);
//Here authmiddleware Token verify karta hai

export default router;
