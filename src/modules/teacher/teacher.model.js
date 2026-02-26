// modules/teacher/teacher.model.js
import bcrypt from 'bcrypt';
import db from "../../config/db.js";

export async function getTeacherById(teacher_id, school_id) {
  const connection = await db.getConnection();
  const query = `
    SELECT 
      t.*,
      u.name,
      u.user_email
    FROM teachers t
    JOIN users u ON u.user_id = t.user_id
    WHERE t.teacher_id = ? AND t.school_id = ?
  `;

  const [result] = await connection.query(query, [teacher_id, school_id]);

  return result;
}

export async function updateTeacher(teacher_id, school_id, data) {
  const connection = await db.getConnection();

  try {
    const fields = [];  
    const values = [];  

    if (data.qualification !== undefined) {
      fields.push("qualification = ?");
      values.push(data.qualification);
    }

    if (data.experience_years !== undefined) {
      fields.push("experience_years = ?");
      values.push(data.experience_years);
    }

    if (fields.length === 0) return 0;

    const sql = `UPDATE teachers SET ${fields.join(", ")} WHERE teacher_id = ? AND school_id = ?`;
    values.push(teacher_id, school_id);

    const [rows] = await connection.query(
      `SELECT 
        t.teacher_id,
        t.user_id,
        t.qualification,
        t.experience_years,
        u.name,
        u.user_email
      FROM teachers t
      JOIN users u ON t.user_id = u.user_id
      WHERE t.teacher_id = ? AND t.school_id = ?`,
      [teacher_id, school_id]
    );

    return rows[0]; 

  } finally {
    connection.release();
  }
}

export async function createNotification(data) {
  const sql = `
    INSERT INTO class_notifications
    (school_id, class_id, section_id, title, message, created_by)
    VALUES (?, ?, ?, ?, ?, ?)s
  `;

  const [result] = await db.query(sql, [
    data.school_id,
    data.class_id,
    data.section_id,
    data.title,
    data.message,
    data.created_by
  ]);

  return result.insertId;
}

export async function getStudentNotifications(school_id, class_id, section_id) {
  const sql = `
    SELECT notification_id, title, message, created_at
    FROM class_notifications
    WHERE school_id = ?
      AND class_id = ?
      AND section_id = ?
      AND status = 1
    ORDER BY created_at DESC
  `;

  const [rows] = await db.query(sql, [
    school_id,
    class_id,
    section_id
  ]);

  return rows;
}

export async function getTeacherAttendanceByTeacherId(
  school_id,
  teacher_id
) {
  const [rows] = await db.query(
    `
    SELECT 
      attendance_id,
      attendance_date,
      status,
      remarks
    FROM teacher_attendance
    WHERE school_id = ?
      AND teacher_id = ?
    ORDER BY attendance_date DESC
    `,
    [school_id, teacher_id]
  );

  return rows;
}