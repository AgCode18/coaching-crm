import express from "express";

import {
  loginSuperAdmin,
  getSuperAdminProfile,
  logoutSuperAdmin,
} from "../controllers/superAdminAuth.controller.js";

import { protectSuperAdmin } from "../middleware/superAdminAuth.js";

const router = express.Router();

// Super Admin Login
router.post("/login", loginSuperAdmin);

// Get Super Admin Profile
router.get("/me", protectSuperAdmin, getSuperAdminProfile);

// Super Admin Logout
router.post("/logout", protectSuperAdmin, logoutSuperAdmin);

export default router;
