import db from "../../config/db.js";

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
      sa.attendance_id,
      sa.attendance_date,
      sa.status,
      sa.remarks,
      u.name AS student_name
    FROM student_attendance sa
    JOIN students s 
        ON sa.student_id = s.student_id
    JOIN users u 
        ON s.user_id = u.user_id
    WHERE sa.school_id = ?
      AND sa.student_id = ?
    ORDER BY sa.attendance_date DESC
    `,
    [school_id, student_id]
  );

  return rows;
}

/////////////////////////homework/////////////////
export async function getHomeworkStudent(homework_id, student_id, school_id) {
  const [rows] = await db.query(
    `SELECT hs.*
     FROM homework_students hs
     JOIN homeworks h ON h.homework_id = hs.homework_id
     WHERE hs.homework_id  = ?
       AND hs.student_id   = ?
       AND h.school_id     = ?
       AND hs.is_active    = 1
       AND hs.deleted_at   IS NULL`,
    [homework_id, student_id, school_id],
  );
  return rows[0] || null;
}

export async function submitHomework({ homework_id, student_id, attachment }) {
  await db.query(
    `UPDATE homework_students
     SET submission_file = ?,
         status          = 'submitted',
         submitted_at    = NOW()
     WHERE homework_id  = ?
       AND student_id   = ?
       AND is_active    = 1`,
    [attachment, homework_id, student_id],
  );
}

export async function getStudentHomeworkSubjectWise(student_id, school_id) {
  const [rows] = await db.query(
    `SELECT
        sub.subject_id,
        sub.subject_name,
        h.homework_id,
        h.description,
        h.due_date,
        h.attachment,
        hs.status,
        hs.submitted_at,
        hs.submission_file

     FROM homework_students hs
     JOIN homeworks h  ON h.homework_id  = hs.homework_id
     JOIN subjects sub ON sub.subject_id = h.subject_id

     WHERE hs.student_id  = ?
       AND h.school_id    = ?
       AND hs.is_active   = 1
       AND hs.deleted_at  IS NULL
       AND h.deleted_at   IS NULL
       AND h.status       = 1

     ORDER BY sub.subject_name, h.due_date DESC`,
    [student_id, school_id],
  );
  return rows;
}

