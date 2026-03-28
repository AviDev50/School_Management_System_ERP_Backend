// middlewares/homeworkUpload.middleware.js
import multer from "multer";
import path from "path";

// 🔹 Teacher/Admin — uploads/teacherHomework/
const teacherStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/teacherHomework/");
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  },
});

// 🔹 Student — uploads/studentHomework/
const studentStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/studentHomework/");
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  },
});

// 🔹 Sirf PDF allowed — dono ke liye same filter
const pdfOnlyFilter = (req, file, cb) => {
  if (file.mimetype === "application/pdf") {
    cb(null, true);
  } else {
    cb(new Error("Only PDF files are allowed"), false);
  }
};

// 🔹 Teacher/Admin upload — single PDF, optional
export const teacherHomeworkUpload = multer({
  storage: teacherStorage,
  fileFilter: pdfOnlyFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

// 🔹 Student upload — single PDF, optional
export const studentHomeworkUpload = multer({
  storage: studentStorage,
  fileFilter: pdfOnlyFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});
