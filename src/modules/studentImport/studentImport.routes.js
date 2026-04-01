import express from 'express';
import multer from 'multer';
import * as studentImportController from './studentImport.controller.js';
import {
  superAdminMiddleware,
  validateSuperAdminSecret,
} from "../../middlewares/superadmin.middleware.js";

const router = express.Router();

// multer config - memory storage (file disk pe save nahi hogi)
const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    if (
      file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
      file.mimetype === 'application/vnd.ms-excel'
    ) {
      cb(null, true);
    } else {
      cb(new Error('Only Excel files are allowed'), false);
    }
  },
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB max
});

// super admin only
router.post(
  '/import/:school_id',
  superAdminMiddleware,
  upload.single('file'),
  studentImportController.importStudents
);

export default router;