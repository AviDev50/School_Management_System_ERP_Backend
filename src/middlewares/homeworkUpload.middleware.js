import multer from "multer";
import path from "path";
import fs from "fs";

const teacherStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = "uploads/teacherHomework/";
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  },
});

const studentStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = "uploads/studentHomework/";
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  },
});

// PDF + Image dono allow
const pdfAndImageFilter = (req, file, cb) => {
  const allowed = ["application/pdf", "image/jpeg", "image/jpg", "image/png"];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only PDF and image files (JPG, PNG) are allowed"), false);
  }
};

// Teacher — 1MB per file, 1 PDF + 2 photos
export const teacherHomeworkUpload = multer({
  storage: teacherStorage,
  fileFilter: pdfAndImageFilter,
  limits: { fileSize: 1 * 1024 * 1024 }, // 1MB
}).fields([
  { name: "submission_pdf",    maxCount: 1 },
  { name: "submission_photos", maxCount: 2 },
]);

// Student — 1MB per file, 1 PDF + 2 photos
export const studentHomeworkUpload = multer({
  storage: studentStorage,
  fileFilter: pdfAndImageFilter,
  limits: { fileSize: 1 * 1024 * 1024 }, // 1MB
}).fields([
  { name: "submission_pdf",    maxCount: 1 },
  { name: "submission_photos", maxCount: 2 },
]);