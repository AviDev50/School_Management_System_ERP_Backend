import db from "../../config/db.js";

export async function getStudentById(
  student_id,
  school_id,
  class_id,
  section_id
) {
  const connection = await db.getConnection();

  const query = `
    SELECT 
      s.*,
      u.name,
      u.user_email
    FROM students s
    JOIN users u ON u.user_id = s.user_id
    WHERE 
        s.student_id = ?
        AND s.school_id = ?
        AND s.class_id = ?
        AND s.section_id = ?
  `;

  const [result] = await connection.query(query, [
    student_id,
    school_id,
    class_id,
    section_id,
  ]);

  return result;
}

// Checking here user_email exists excluding user
export async function checkuser_emailExistsExcludingUser(user_email, schoolId, excludeUserId, connection = null) {
  const conn = connection || await db.getConnection();

  try {
    const [users] = await conn.query(
      'SELECT user_id FROM users WHERE user_email = ? AND school_id = ? AND user_id != ?',
      [user_email, schoolId, excludeUserId]
    );
    return users.length > 0;
  } finally {
    if (!connection) conn.release();
  }
}

// Checking here admission number exists excluding student
export async function checkAdmissionNoExistsExcludingStudent(admissionNo, schoolId, excludeStudentId, connection = null) {
  const conn = connection || await db.getConnection();

  try {
    const [students] = await conn.query(
      'SELECT student_id FROM students WHERE admission_no = ? AND school_id = ? AND student_id != ?',
      [admissionNo, schoolId, excludeStudentId]
    );
    return students.length > 0;
  } finally {
    if (!connection) conn.release();
  }
}

export async function getStudentAttendanceForStudentSideService(
  school_id,
  student_id
) {
  return await studentModel.getStudentAttendanceByStudentId(
    school_id,
    student_id
  );
}

export async function getStudentAttendanceByStudentId(
  school_id,
  student_id
) {
  const [rows] = await db.query(
    `
    SELECT 
      attendance_id,
      attendance_date,
      status,
      remarks
    FROM student_attendance
    WHERE school_id = ?
      AND student_id = ?
    ORDER BY attendance_date DESC
    `,
    [school_id, student_id]
  );

  return rows;
}
