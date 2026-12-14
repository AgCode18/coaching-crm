
import express from "express";
import { protectSuperAdmin } from "../middleware/superAdminAuth.js";

import {
  getSecurityOverview,
  getActiveSessions,
  revokeSession,
  revokeOtherSessions,
  revokeAllSessions,
  getLoginHistory,
} from "../controllers/superAdminSecurity.controller.js";

const router = express.Router();

router.use(protectSuperAdmin);

router.get("/overview", getSecurityOverview);
router.get("/sessions", getActiveSessions);
router.delete("/sessions/others", revokeOtherSessions);
router.delete("/sessions/all", revokeAllSessions);
router.delete("/sessions/:sessionId", revokeSession);
router.get("/login-history", getLoginHistory);

export default router;
