// modules/certificates/certificate.routes.js

import express from "express";
import * as certificateController from "./certificate.controller.js";
import { authMiddleware } from "../../middlewares/auth.middleware.js";
import { checkPermission } from "../../middlewares/permission.middleware.js";

const router = express.Router();

// ==================== TEMPLATE ROUTES (School Admin only) ====================

router.post(
  "/createTemplate",
  authMiddleware,
  checkPermission("manage_certificate"),
  certificateController.createTemplate,
);

router.get(
  "/getAllTemplates",
  authMiddleware,
  checkPermission("view_certificate"),
  certificateController.getAllTemplates,
);

router.get(
  "/templates/:id",
  authMiddleware,
  checkPermission("view_certificate"),
  certificateController.getTemplateById,
);

router.put(
  "/templates/:id",
  authMiddleware,
  checkPermission("manage_certificate"),
  certificateController.updateTemplate,
);

router.delete(
  "/templates/:id",
  authMiddleware,
  checkPermission("manage_certificate"),
  certificateController.deleteTemplate,
);

// ==================== STUDENT CERTIFICATE ROUTES ====================

router.post(
  "/generateCertificate",
  authMiddleware,
  checkPermission("manage_certificate"),
  certificateController.generateCertificate,
);

router.get(
  "/student/:studentId",
  authMiddleware,
  checkPermission("view_certificate"),
  certificateController.getStudentCertificates,
);

router.get(
  "/:id/preview",
  authMiddleware,
  checkPermission("view_certificate"),
  certificateController.getCertificatePreview,
);

export default router;
