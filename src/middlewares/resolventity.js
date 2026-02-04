import db from "../config/db.js";

export async function resolveEntity(req, res, next) {
  const { user_id, role, school_id } = req.user;

  if (role === "student") {
    const [rows] = await db.query(
      `SELECT student_id FROM students WHERE user_id = ? AND school_id = ? AND class_id = ? AND section_id = ?`,
      [user_id, school_id, class_id, section_id]
    );

    if (!rows.length) {
      return res.status(403).json({
        success: false,
        message: "Student entity not found"
      });
    }

    req.user.student_id = rows[0].student_id;
  }

  if (role === "teacher") {
    const [rows] = await db.query(
      `SELECT teacher_id FROM teachers WHERE user_id = ? AND school_id = ?`,
      [user_id, school_id]
    );

    if (!rows.length) {
      return res.status(403).json({
        success: false,
        message: "Teacher entity not found"
      });
    }

    req.user.teacher_id = rows[0].teacher_id;
  }

  if (role === "accountant") {
    const [rows] = await db.query(
      `SELECT accountant_id FROM accountants WHERE user_id = ? AND school_id = ?`,
      [user_id, school_id]
    );

    if (!rows.length) {
      return res.status(403).json({
        success: false,
        message: "accountant entity not found"
      });
    }

    req.user.accountant_id = rows[0].accountant_id;
  }

   if (role === "school_admin") {
    const [rows] = await db.query(
      `SELECT user_id FROM users WHERE user_id = ? AND school_id = ?`,
      [user_id, school_id]
    );

    if (!rows.length) {
      return res.status(403).json({
        success: false,
        message: "school_admin entity not found"
      });
    }

    req.user.school_admin = rows[0].school_admin;
  }

  next();
}
