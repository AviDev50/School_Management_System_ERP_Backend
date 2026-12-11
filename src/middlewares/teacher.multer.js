import multer from "multer";
import path from "path";
import fs from "fs";

const baseDir = "uploads/teachers";
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const fileFilter = (_req, file, cb) => {
  const allowedTypes = file.fieldname === "teacher_photo"
    ? ["image/jpeg", "image/png"]
    : ["image/jpeg", "image/png", "application/pdf"];

  if (!allowedTypes.includes(file.mimetype)) {
    return cb(new Error("Only JPG, PNG, and PDF documents are allowed"));
  }

  cb(null, true);
};

function ensureFolder(folderPath) {
  if (!fs.existsSync(folderPath)) {
    fs.mkdirSync(folderPath, { recursive: true });
  }
}

const storage = multer.diskStorage({
  destination: (_req, file, cb) => {
    const map = {
      teacher_photo: "teacher_photo",
      aadhar_card: "aadhar_card"
    };

    const folder = map[file.fieldname];
    if (!folder) return cb(new Error("Unexpected upload field"));
    const folderPath = path.join(baseDir, folder);

    ensureFolder(folderPath);
    cb(null, folderPath);
  },

  filename: (_req, file, cb) => {
    const ext = file.mimetype === "application/pdf" ? ".pdf" : file.mimetype === "image/png" ? ".png" : ".jpg";
    cb(null, `${file.fieldname}-${Date.now()}${ext}`);
  }
});

export const teacherUpload = multer({ storage, fileFilter, limits: { fileSize: MAX_FILE_SIZE, files: 2 } }).fields([
  { name: "teacher_photo", maxCount: 1 },
  { name: "aadhar_card", maxCount: 1 }
]);
