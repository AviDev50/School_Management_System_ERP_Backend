import multer from "multer";
import path from "path";
import fs from "fs";

const baseDir = "uploads/students";
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const fileFilter = (_req, file, cb) => {
  const imageFields = new Set(["student_photo", "father_photo", "mother_photo"]);
  const allowedTypes = imageFields.has(file.fieldname)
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
      student_photo: "student_photo",
      aadhar_card: "aadhar_card",
      father_photo: "father_photo",
      mother_photo: "mother_photo"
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

export const studentUpload = multer({ storage, fileFilter, limits: { fileSize: MAX_FILE_SIZE, files: 4 } }).fields([
  { name: "student_photo", maxCount: 1 },
  { name: "aadhar_card", maxCount: 1 },
  { name: "father_photo", maxCount: 1 },
  { name: "mother_photo", maxCount: 1 }
]);
