import express from "express";
import * as cmsController from "./cms.controller.js";
import { verifyToken } from "../authorization/authorization.controller.js";
import {
  superAdminMiddleware,
  validateSuperAdminSecret,
} from "../../middlewares/superadmin.middleware.js";

const router = express.Router();

// Public routes — token nahi chahiye
router.get("/getCmsPage/:page_type", cmsController.getCmsPage);

// Super Admin protected routes
router.get("/getAllCmsPages", superAdminMiddleware, cmsController.getAllCmsPages);
router.post("/createCmsPage", superAdminMiddleware, cmsController.createCmsPage);
router.put("/updateCmsPage", superAdminMiddleware, cmsController.updateCmsPage);

export default router;