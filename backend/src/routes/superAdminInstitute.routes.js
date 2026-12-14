import express from "express";
import { protectSuperAdmin } from "../middleware/superAdminAuth.js";

import {
  createInstitute,
  getAllInstitutes,
  getInstituteById,
  updateInstitute,
  updateInstituteStatus,
} from "../controllers/superAdminInstitute.controller.js";

const router = express.Router();

router.use(protectSuperAdmin);

router.post("/", createInstitute);
router.get("/", getAllInstitutes);
router.get("/:id", getInstituteById);
router.patch("/:id", updateInstitute);
router.patch("/:id/status", updateInstituteStatus);

export default router;
