import { Router } from "express";

import {
  instituteLogin,
  getInstituteProfile,
  changeInstitutePassword,
  instituteLogout,
} from "../controllers/instituteAuth.controller.js";

import instituteAuthMiddleware from "../middleware/instituteAuth.middleware.js";

const router = Router();

// Public route
router.post("/login", instituteLogin);

// Protected routes
router.get("/me", instituteAuthMiddleware, getInstituteProfile);

router.post(
  "/change-password",
  instituteAuthMiddleware,
  changeInstitutePassword,
);

router.post("/logout", instituteAuthMiddleware, instituteLogout);

export default router;
