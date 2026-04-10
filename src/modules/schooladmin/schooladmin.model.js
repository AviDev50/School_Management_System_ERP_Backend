import db from "../../config/db.js";

export async function findUserByEmailAndSchool(
  user_email,
  school_id,
  connection,
) {
  const [rows] = await connection.query(
    `SELECT user_id 
     FROM users 
     WHERE user_email = ? AND school_id = ?`,
    [user_email, school_id],
  );

  return rows;
}

export async function insertUser(data, connection) {
  const [result] = await connection.query(
    `INSERT INTO users
     (school_id, name, user_email, password, role)
     VALUES (?, ?, ?, ?, ?)`,
    [data.school_id, data.name, data.user_email, data.password, data.role],
  );

  return result.insertId;
}

export async function createStudent(data, connection) {
  const [result] = await connection.query(
    `INSERT INTO students
     (school_id,user_id,section_id,class_id,admission_no,gender,
      dob,mobile_number,father_name,mother_name,address,
      student_photo,aadhar_card,father_photo,mother_photo,religion,
      academic_year,passed_out,\`transfer\`,blood_group,category,
      aadhar_number,father_occupation,father_mobile,
      mother_occupation,mother_mobile,guardian_name,
      emergency_contact_number,city,state,pincode)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.school_id,
      data.user_id,
      data.section_id,
      data.class_id,
      data.admission_no,
      data.gender,
      data.dob,
      data.mobile_number,
      data.father_name,
      data.mother_name,
      data.address,
      data.student_photo,
      data.aadhar_card,
      data.father_photo,
      data.mother_photo,
      data.religion,
      data.academic_year,
      data.passed_out || 0,
      data.transfer || 0,
      data.blood_group,
      data.category,
      data.aadhar_number,
      data.father_occupation,
      data.father_mobile,
      data.mother_occupation,
      data.mother_mobile,
      data.guardian_name,
      data.emergency_contact_number,
      data.city,
      data.state,
      data.pincode,
    ],
  );

  return result.insertId;
}

export async function createTeacher(data, connection) {
  const [result] = await connection.query(
    `INSERT INTO teachers
     (school_id,
      user_id,
      qualification,
      father_name,
      mother_name,
      mobile_number,
      address,
      experience_years,
      joining_date,
      employee_id,
      gender,
      dob,
      employment_type,
      designation,
      teacher_photo,
      aadhar_card)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.school_id,
      data.user_id,
      data.qualification,
      data.father_name,
      data.mother_name,
      data.mobile_number,
      data.address,
      data.experience_years,
      data.joining_date,
      data.employee_id,
      data.gender,
      data.dob,
      data.employment_type,
      data.designation,
      data.teacher_photo,
      data.aadhar_card,
    ],
  );

  return result.insertId;
}

export async function createAccountant(data, connection) {
  const [result] = await connection.query(
    `INSERT INTO accountants
     (school_id,user_id,qualification,father_name,mother_name,mobile_number,experience_years,address,accountant_photo,aadhar_card)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.school_id,
      data.user_id,
      data.qualification,
      data.father_name,
      data.mother_name,
      data.mobile_number,
      data.experience_years,
      data.address,
      data.accountant_photo,
      data.aadhar_card,
    ],
  );

  return result.insertId;
}

/**
 * Here we Get students list with pagination
 */
export async function getStudentsList({
  school_id,
  class_id,
  section_id,
  search,
  limit,
  offset,
}) {
  const connection = await db.getConnection();
  try {
    let sql = `
      SELECT 
        u.user_id,
        u.name,
        u.user_email,
        u.status,
        s.*,
        c.class_name,
        sec.section_name
      FROM users u
      JOIN students s ON s.user_id = u.user_id
      LEFT JOIN classes c ON c.class_id = s.class_id
      LEFT JOIN sections sec ON sec.section_id = s.section_id
      WHERE u.school_id = ?
        AND u.role = 'student'
        AND u.status = 1
    `;

    const values = [school_id];

    if (class_id) {
      sql += " AND s.class_id = ?";
      values.push(class_id);
    }

    if (section_id) {
      sql += " AND s.section_id = ?";
      values.push(section_id);
    }

    if (search && search.trim() !== "") {
      sql += ` AND (u.name LIKE ? OR s.admission_no LIKE ?)`;
      values.push(`%${search}%`, `%${search}%`);
    }

    sql += " ORDER BY u.created_at DESC LIMIT ? OFFSET ?";
    values.push(limit, offset);

    const [rows] = await connection.query(sql, values);

    return rows;
  } finally {
    connection.release();
  }
}

export async function getTotalStudentsCount(
  school_id,
  class_id,
  section_id,
  search,
) {
  const connection = await db.getConnection();
  try {
    let sql = `
      SELECT COUNT(*) as total
      FROM users u
      JOIN students s ON s.user_id = u.user_id
      WHERE u.school_id = ?
        AND u.role = 'student'
        AND u.status = 1
    `;

    const values = [school_id];

    if (class_id) {
      sql += " AND s.class_id = ?";
      values.push(class_id);
    }

    if (section_id) {
      sql += " AND s.section_id = ?";
      values.push(section_id);
    }

    if (search && search.trim() !== "") {
      sql += ` AND (u.name LIKE ? OR s.admission_no LIKE ?)`;
      values.push(`%${search}%`, `%${search}%`);
    }

    const [rows] = await connection.query(sql, values);
    return rows[0].total;
  } finally {
    connection.release();
  }
}

export async function getTeachersList({ school_id, limit, offset }) {
  const connection = await db.getConnection();
  try {
    const [rows] = await connection.query(
      `
      SELECT 
        u.user_id,
        u.name,
        u.user_email,
        u.status,
        t.teacher_id,
        t.school_id,
        t.qualification,
		    t.father_name,
		    t.mother_name,
		    t.mobile_number,
		    t.address,
        t.experience_years,
        t.joining_date,
		    t.teacher_photo,
        t.aadhar_card
      FROM users u
      JOIN teachers t ON t.user_id = u.user_id
      WHERE u.school_id = ?
        AND u.role = 'teacher'
        AND u.status = 1
      ORDER BY u.created_at DESC
      LIMIT ? OFFSET ?`,
      [school_id, limit, offset],
    );

    return rows;
  } finally {
    connection.release();
  }
}

export async function getTotalTeachersCount(school_id) {
  const connection = await db.getConnection();
  try {
    const [[result]] = await connection.query(
      `
      SELECT COUNT(*) AS total
      FROM users
      WHERE school_id = ?
        AND role = 'teacher'
        AND status = 1
      `,
      [school_id],
    );

    return result.total;
  } finally {
    connection.release();
  }
}

export async function getAccountantsList({ school_id, limit, offset }) {
  const connection = await db.getConnection();
  try {
    const [rows] = await connection.query(
      ` SELECT 
        u.name,
        u.user_email,
        u.status,
        a.accountant_id,
        a.qualification,
        a.accountant_photo,
        a.aadhar_card
        a.father_name,
		    a.mother_name,
		    a.mobile_number,
        a.experience_years,
		    a.address
      FROM users u
      JOIN accountants a ON a.user_id = u.user_id
      WHERE u.school_id = ?
        AND u.role = 'accountant'
        AND u.status = 1
      ORDER BY u.created_at DESC
      LIMIT ? OFFSET ?`,
      [school_id, limit, offset],
    );

    return rows;
  } finally {
    connection.release();
  }
}

export async function getTotalAccountantsCount(school_id) {
  const connection = await db.getConnection();
  try {
    const [[result]] = await connection.query(
      `
      SELECT COUNT(*) AS total
      FROM users
      WHERE school_id = ?
        AND role = 'accountant'
        AND status = 1
      `,
      [school_id],
    );

    return result.total;
  } finally {
    connection.release();
  }
}

export async function createClass(school_id, data) {
  const connection = await db.getConnection();
  try {
    const { class_name, class_order, class_details } = data;

    const [result] = await connection.query(
      `INSERT INTO classes 
       (school_id, class_name, class_order, class_details)
       VALUES (?, ?, ?, ?)`,
      [school_id, class_name, class_order, class_details || null],
    );

    return { class_id: result.insertId };
  } finally {
    connection.release();
  }
}

//reuse this , remove from super admin model
async function generateUniqueClassCode(connection, schoolId, className) {
  let baseCode = className
    .replace(/[^a-zA-Z0-9]/g, "")
    .substring(0, 3)
    .toUpperCase();

  let finalCode = baseCode;
  let counter = 1;

  while (true) {
    const [rows] = await connection.query(
      `SELECT class_id FROM classes 
       WHERE school_id = ? AND class_code = ?`,
      [schoolId, finalCode],
    );

    if (rows.length === 0) break;

    finalCode = `${baseCode}${counter}`;
    counter++;
  }

  return finalCode;
}

export async function updateClass(class_id, school_id, data) {
  const connection = await db.getConnection();

  try {
    const { class_name, class_details, status } = data;

    const [existingRows] = await connection.query(
      `SELECT class_name FROM classes 
       WHERE class_id = ? AND school_id = ?`,
      [class_id, school_id],
    );

    if (existingRows.length === 0) {
      return 0;
    }

    let classCode;

    // here we do If class name changed → regenerate code
    if (class_name && class_name !== existingRows[0].class_name) {
      classCode = await generateUniqueClassCode(
        connection,
        school_id,
        class_name,
      );
    } else {
      // otherwise we keep old code
      const [codeRow] = await connection.query(
        `SELECT class_code FROM classes 
         WHERE class_id = ? AND school_id = ?`,
        [class_id, school_id],
      );
      classCode = codeRow[0].class_code;
    }

    const [result] = await connection.query(
      `UPDATE classes 
       SET class_name = ?, 
           class_code = ?, 
           class_details = ?, 
           status = ?
       WHERE class_id = ? AND school_id = ?`,
      [
        class_name,
        classCode,
        class_details || null,
        status,
        class_id,
        school_id,
      ],
    );

    return result.affectedRows;
  } finally {
    connection.release();
  }
}

export async function getAllClasses(school_id) {
  const connection = await db.getConnection();
  try {
    const [rows] = await connection.query(
      `SELECT 
         class_id,
         class_name,
         class_code,
         class_details,
         status
       FROM classes
       WHERE school_id = ?
       AND status = 1
       ORDER BY class_order ASC`,
      [school_id],
    );

    return rows;
  } finally {
    connection.release();
  }
}

export async function deleteClass(class_id, school_id) {
  const connection = await db.getConnection();
  try {
    const [result] = await connection.query(
      `UPDATE classes 
       SET status = 0
       WHERE class_id = ? AND school_id = ?`,
      [class_id, school_id],
    );

    return result.affectedRows;
  } finally {
    connection.release();
  }
}

//write api work in server
export async function createSingleSection(
  school_id,
  class_id,
  section_name,
  capacity,
) {
  const connection = await db.getConnection();

  try {
    const [result] = await connection.query(
      `INSERT INTO sections 
       (school_id, class_id, section_name, capacity, status)
       VALUES (?, ?, ?, ?, 1)`,
      [school_id, class_id, section_name, capacity],
    );

    return {
      section_id: result.insertId,
      section_name,
      capacity,
    };
  } finally {
    connection.release();
  }
}

//write api work in server
export async function bulkCreateSections(school_id, class_id, sections) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const insertedSections = [];

    for (const sec of sections) {
      const [result] = await connection.query(
        `INSERT INTO sections 
         (school_id, class_id, section_name, capacity, status)
         VALUES (?, ?, ?, ?, 1)`,
        [school_id, class_id, sec.section_name, sec.capacity],
      );

      insertedSections.push({
        section_id: result.insertId,
        section_name: sec.section_name,
        capacity: sec.capacity,
      });
    }

    await connection.commit();

    return insertedSections;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

//write api work in server
export async function bulkUpdateSections(school_id, updates) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();
    const updatedSections = [];

    for (const { section_id, updateData } of updates) {
      const fields = [];
      const values = [];

      for (const key in updateData) {
        fields.push(`${key} = ?`);
        values.push(updateData[key]);
      }

      values.push(school_id, section_id);

      const [result] = await connection.query(
        `UPDATE sections 
         SET ${fields.join(", ")} 
         WHERE school_id = ? AND section_id = ?`,
        values,
      );

      if (result.affectedRows === 0) {
        throw new Error(
          `Section ID ${section_id} not found or no changes applied`,
        );
      }

      updatedSections.push({ section_id, ...updateData });
    }

    await connection.commit();
    return updatedSections;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

//for single //write api work in server
export async function updateSection(school_id, section_id, updateData) {
  const connection = await db.getConnection();

  try {
    const fields = [];
    const values = [];

    for (const key in updateData) {
      fields.push(`${key} = ?`);
      values.push(updateData[key]);
    }

    values.push(school_id, section_id);

    const [result] = await connection.query(
      `UPDATE sections 
       SET ${fields.join(", ")} 
       WHERE school_id = ? AND section_id = ?`,
      values,
    );

    if (result.affectedRows === 0) {
      throw new Error("Section not found or no changes applied");
    }

    return { section_id, ...updateData };
  } finally {
    connection.release();
  }
}

export async function getAllSections(school_id, class_id) {
  const connection = await db.getConnection();
  try {
    const [rows] = await connection.query(
      `SELECT 
         s.section_id,
         s.class_id,
		     s.class_name,
         s.section_name AS section,
         s.capacity,
         COUNT(st.student_id) AS current_students,

         CONCAT(
           s.section_name,
           ' (',
           COUNT(st.student_id),
           '/',
           s.capacity,
           ') - ',
           CASE 
             WHEN COUNT(st.student_id) >= s.capacity 
             THEN 'Full'
             ELSE 'Vacant'
           END
         ) AS section_name,

         CASE 
           WHEN COUNT(st.student_id) >= s.capacity 
           THEN TRUE
           ELSE FALSE
         END AS full

       FROM sections s
	   FROM sections s
       JOIN classes c 
         ON c.class_id = s.class_id
        AND c.school_id = s.school_id

       LEFT JOIN students st 
         ON st.section_id = s.section_id
         AND st.school_id = s.school_id
		 

       WHERE s.school_id = ?
         AND s.class_id = ?
         AND s.status = 1

       GROUP BY s.section_id
       ORDER BY s.section_name ASC`,
      [school_id, class_id],
    );

    return rows;
  } finally {
    connection.release();
  }
}

export async function deleteSection(section_id, school_id) {
  const connection = await db.getConnection();
  try {
    const [result] = await connection.query(
      `UPDATE sections
       SET status = 0
       WHERE section_id = ? AND school_id = ?`,
      [section_id, school_id],
    );

    return result.affectedRows;
  } finally {
    connection.release();
  }
}

export async function createSubject(school_id, subject_name, assessment_model) {
  const connection = await db.getConnection();
  try {
    const [result] = await connection.query(
      `INSERT INTO subjects 
       (school_id,subject_name,assessment_model)
       VALUES (?, ?, ?)`,
      [school_id, subject_name, assessment_model],
    );

    return { subject_id: result.insertId };
  } finally {
    connection.release();
  }
}

export async function getSubjectByName(school_id, subject_name) {
  const query = `
    SELECT subject_id
    FROM subjects
    WHERE school_id = ?
      AND subject_name = ?
      AND status = 1
    LIMIT 1
  `;

  const [rows] = await db.execute(query, [school_id, subject_name]);
  return rows.length ? rows[0] : null;
}

export async function updateSubject(
  subject_id,
  subject_name,
  assessment_model,
  school_id,
) {
  const connection = await db.getConnection();

  try {
    const [result] = await connection.query(
      `UPDATE subjects
       SET subject_name = ?, assessment_model = ?
       WHERE subject_id = ? AND school_id = ?`,
      [subject_name, assessment_model, subject_id, school_id],
    );

    return result.affectedRows;
  } finally {
    connection.release();
  }
}

export async function getAllSubjects(school_id) {
  const connection = await db.getConnection();
  try {
    const [rows] = await connection.query(
      `SELECT 
         subject_id,
         subject_name,
         assessment_model,
         status
       FROM subjects
       WHERE school_id = ? AND status = 1
       ORDER BY subject_name ASC`,
      [school_id],
    );

    return rows;
  } finally {
    connection.release();
  }
}

export async function deleteSubject(subject_id, school_id) {
  const connection = await db.getConnection();
  try {
    const [result] = await connection.query(
      `UPDATE subjects
       SET status = 0
       WHERE subject_id = ? AND school_id = ?`,
      [subject_id, school_id],
    );

    return result.affectedRows;
  } finally {
    connection.release();
  }
}

export async function createTimetable(data) {
  const connection = await db.getConnection();
  try {
    const sql = `
      INSERT INTO timetables
      (school_id, class_id, section_id, subject_id, teacher_id, day_of_week, start_time, end_time)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;
    await connection.query(sql, [
      data.school_id,
      data.class_id,
      data.section_id,
      data.subject_id,
      data.teacher_id,
      data.day_of_week,
      data.start_time,
      data.end_time,
    ]);
  } finally {
    connection.release();
  }
}

export async function updateTimetable(timetable_id, school_id, data) {
  const connection = await db.getConnection();
  try {
    const sql = `
      UPDATE timetables
      SET 
        subject_id = ?,
        teacher_id = ?,
        day_of_week = ?,
        start_time = ?,
        end_time = ?
      WHERE timetable_id = ? AND school_id = ?
    `;

    await connection.query(sql, [
      data.subject_id,
      data.teacher_id,
      data.day_of_week,
      data.start_time,
      data.end_time,
      timetable_id,
      school_id,
    ]);
  } finally {
    connection.release();
  }
}

export async function deleteTimetable(timetable_id) {
  const connection = await db.getConnection();
  try {
    await connection.query("DELETE FROM timetables WHERE timetable_id = ?", [
      timetable_id,
    ]);
  } finally {
    connection.release();
  }
}

export async function getTimetable({ school_id, class_id, section_id }) {
  const connection = await db.getConnection();
  try {
    const [rows] = await connection.query(
      `
      SELECT 
        tt.timetable_id,
        tt.day_of_week,
        tt.start_time,
        tt.end_time,

        c.class_id,
        c.class_name,

        sec.section_id,
        sec.section_name,

        sub.subject_id,
        sub.subject_name,

        t.teacher_id,
        u.name AS teacher_name

      FROM timetables tt

      JOIN classes c 
        ON c.class_id = tt.class_id 
       AND c.school_id = tt.school_id

      JOIN sections sec 
        ON sec.section_id = tt.section_id 
       AND sec.school_id = tt.school_id

      JOIN subjects sub 
        ON sub.subject_id = tt.subject_id 
       AND sub.school_id = tt.school_id

      JOIN teachers t 
        ON t.teacher_id = tt.teacher_id 
       AND t.school_id = tt.school_id

      JOIN users u 
        ON u.user_id = t.user_id

      WHERE tt.school_id = ?
        AND tt.class_id = ?
        AND tt.section_id = ?

      ORDER BY tt.day_of_week, tt.start_time
      `,
      [school_id, class_id, section_id],
    );

    return rows;
  } finally {
    connection.release();
  }
}

//without fee head
// export async function getStudentById(student_id, school_id) {
//   const connection = await db.getConnection();

//   const query = `
//     SELECT
//       s.*,
//       u.name,
//       u.user_email
//     FROM students s
//     JOIN users u ON u.user_id = s.user_id
//     WHERE s.student_id = ? AND s.school_id = ?
//   `;

//   const [result] = await connection.query(query, [student_id, school_id]);

//   return result;
// }

//with fee head
export async function getStudentById(student_id, school_id) {
  const connection = await db.getConnection();

  // student details
  const studentQuery = `
    SELECT 
      s.*,
      u.name,
      u.user_email
    FROM students s
    JOIN users u ON u.user_id = s.user_id
    WHERE s.student_id = ? AND s.school_id = ?
  `;

  const [student] = await connection.query(studentQuery, [
    student_id,
    school_id,
  ]);

  if (student.length === 0) {
    return null;
  }

  // fee head names
  const feeHeadQuery = `
    SELECT fh.head_name
    FROM student_fees sf
    JOIN fees f ON f.fee_id = sf.fee_id
    JOIN fee_heads fh ON fh.fee_head_id = f.fee_head_id
    WHERE sf.student_id = ?
    AND sf.deleted_at IS NULL
  `;

  const [feeHeads] = await connection.query(feeHeadQuery, [student_id]);

  return {
    ...student[0],
    fee_heads: feeHeads.map((f) => f.head_name),
  };
}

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

export async function getAccountantById(accountant_id, school_id) {
  const connection = await db.getConnection();
  const query = `
    SELECT 
      a.*,
      u.name,
      u.user_email
    FROM accountants a
    JOIN users u ON u.user_id = a.user_id
    WHERE a.accountant_id = ? AND a.school_id = ?
  `;

  const [result] = await connection.query(query, [accountant_id, school_id]);

  return result;
}

export async function insertFee(data) {
  const { school_id, class_id, fee_type, amount, academic_year, status } = data;

  const sql = `
    INSERT INTO fees
    (school_id, class_id, fee_type, amount, academic_year, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `;

  const [result] = await db.execute(sql, [
    school_id,
    class_id,
    fee_type,
    amount,
    academic_year || null,
    status,
  ]);

  return result;
}

//here we get old image path
export async function getStudentPhotosById(student_id, school_id, connection) {
  const [rows] = await connection.query(
    `SELECT student_photo, aadhar_card, father_photo, mother_photo
     FROM students
     WHERE student_id = ? AND school_id = ?`,
    [student_id, school_id],
  );

  return rows[0];
}

export async function updateUserByStudentId(
  student_id,
  school_id,
  fields,
  values,
  connection,
) {
  if (fields.length === 0) return;

  const sql = `
    UPDATE users u
    JOIN students s ON s.user_id = u.user_id
    SET ${fields.join(", ")}
    WHERE s.student_id = ? AND s.school_id = ?
  `;

  await connection.query(sql, [...values, student_id, school_id]);
  const [result] = await connection.query(sql, [
    ...values,
    student_id,
    school_id,
  ]);

  console.log("Affected Rows:", result.affectedRows);
}

export async function updateStudentById(
  student_id,
  school_id,
  fields,
  values,
  connection,
) {
  if (fields.length === 0) return;

  const sql = `
    UPDATE students
    SET ${fields.join(", ")}
    WHERE student_id = ? AND school_id = ?
  `;

  const [result] = await connection.query(sql, [
    ...values,
    student_id,
    school_id,
  ]);

  console.log("Affected Rows:", result.affectedRows);
  console.log("Affected Rows:", result.affectedRows);
}

export async function getTeacherPhotosById(teacher_id, school_id, connection) {
  const [rows] = await connection.query(
    `SELECT teacher_photo, aadhar_card
     FROM teachers
     WHERE teacher_id = ? AND school_id = ?`,
    [teacher_id, school_id],
  );
  return rows[0];
}

export async function updateUserByTeacherId(
  teacher_id,
  school_id,
  fields,
  values,
  connection,
) {
  if (fields.length === 0) return;

  const sql = `
    UPDATE users u
    JOIN teachers t ON t.user_id = u.user_id
    SET ${fields.join(", ")}
    WHERE t.teacher_id = ? AND t.school_id = ?
  `;

  const [result] = await connection.query(sql, [
    ...values,
    teacher_id,
    school_id,
  ]);

  return result;
}

export async function updateTeacherById(
  teacher_id,
  school_id,
  fields,
  values,
  connection,
) {
  if (fields.length === 0) return;

  const sql = `
    UPDATE teachers
    SET ${fields.join(", ")}
    WHERE teacher_id = ? AND school_id = ?
  `;

  const [result] = await connection.query(sql, [
    ...values,
    teacher_id,
    school_id,
  ]);

  return result;
}

export async function getAccountantPhotosById(
  accountant_id,
  school_id,
  connection,
) {
  const [rows] = await connection.query(
    `SELECT accountant_photo, aadhar_card
     FROM accountants
     WHERE accountant_id = ? AND school_id = ?`,
    [accountant_id, school_id],
  );
  return rows[0];
}

export async function updateUserByAccountantId(
  accountant_id,
  school_id,
  fields,
  values,
  connection,
) {
  if (fields.length === 0) return;

  const sql = `
    UPDATE users u
    JOIN accountants a ON a.user_id = u.user_id
    SET ${fields.join(", ")}
    WHERE a.accountant_id = ? AND a.school_id = ?
  `;

  await connection.query(sql, [...values, accountant_id, school_id]);
}

export async function updateAccountantById(
  accountant_id,
  school_id,
  fields,
  values,
  connection,
) {
  if (fields.length === 0) return;

  const sql = `
    UPDATE accountants
    SET ${fields.join(", ")}
    WHERE accountant_id = ? AND school_id = ?
  `;

  await connection.query(sql, [...values, accountant_id, school_id]);
}

export async function softDeleteStudent(student_id, school_id, connection) {
  await connection.query(
    `UPDATE students
     SET status = 0
     WHERE student_id = ? AND school_id = ?`,
    [student_id, school_id],
  );
}

export async function softDeleteUserByStudentId(
  student_id,
  school_id,
  connection,
) {
  await connection.query(
    `UPDATE users u
     JOIN students s ON s.user_id = u.user_id
     SET u.status = 0
     WHERE s.student_id = ? AND s.school_id = ?`,
    [student_id, school_id],
  );
}

export async function softDeleteTeacher(teacher_id, school_id, connection) {
  await connection.query(
    `UPDATE teachers
     SET status = 0
     WHERE teacher_id = ? AND school_id = ?`,
    [teacher_id, school_id],
  );
}

export async function softDeleteUserByTeacherId(
  teacher_id,
  school_id,
  connection,
) {
  await connection.query(
    `UPDATE users u
     JOIN teachers t ON t.user_id = u.user_id
     SET u.status = 0
     WHERE t.teacher_id = ? AND t.school_id = ?`,
    [teacher_id, school_id],
  );
}

export async function softDeleteAccountant(
  accountant_id,
  school_id,
  connection,
) {
  await connection.query(
    `UPDATE accountants
     SET status = 0
     WHERE accountant_id = ? AND school_id = ?`,
    [accountant_id, school_id],
  );
}

export async function softDeleteUserByAccountantId(
  accountant_id,
  school_id,
  connection,
) {
  await connection.query(
    `UPDATE users u
     JOIN accountants a ON a.user_id = u.user_id
     SET u.status = 0
     WHERE a.accountant_id = ? AND a.school_id = ?`,
    [accountant_id, school_id],
  );
}

export async function getNoticesBySchool({ school_id }) {
  const sql = `
    SELECT notice_id, title, message, created_at
    FROM notices
    WHERE school_id = ?
    ORDER BY notice_id DESC
  `;
  const [rows] = await db.execute(sql, [school_id]);
  return rows;
}

export async function getNoticeById({ notice_id, school_id }) {
  const sql = `
    SELECT notice_id, title, message, created_at
    FROM notices
    WHERE notice_id = ? AND school_id = ?
  `;
  const [rows] = await db.execute(sql, [notice_id, school_id]);
  return rows[0];
}

export async function updateNotice({ notice_id, school_id, fields, values }) {
  const sql = `
    UPDATE notices
    SET ${fields.join(", ")}
    WHERE notice_id = ? AND school_id = ?
  `;
  const [result] = await db.execute(sql, [...values, notice_id, school_id]);
  return result;
}

export async function deleteNotice({ notice_id, school_id }) {
  const sql = `
    DELETE FROM notices
    WHERE notice_id = ? AND school_id = ?
  `;
  const [result] = await db.execute(sql, [notice_id, school_id]);
  return result;
}

export async function createNotice({ school_id, title, message }) {
  const sql = `
    INSERT INTO notices (school_id, title, message)
    VALUES (?, ?, ?)
  `;

  const [result] = await db.execute(sql, [school_id, title, message]);

  return result;
}

export async function checkStudentAttendanceExists(
  student_id,
  attendance_date,
) {
  const [rows] = await db.query(
    `SELECT attendance_id FROM student_attendance
     WHERE student_id = ? AND attendance_date = ?`,
    [student_id, attendance_date],
  );
  return rows.length > 0;
}

// export async function createAttendance(data) {
//   const [result] = await db.query(
//     `INSERT INTO student_attendance
//      (school_id, student_id, class_id, section_id, attendance_date, status, remarks, marked_by)
//      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
//     [
//       data.school_id,
//       data.student_id,
//       data.class_id,
//       data.section_id,
//       data.attendance_date,
//       data.status,
//       data.remarks || null,
//       data.marked_by
//     ]
//   );

//   return { attendance_id: result.insertId };
// }

export async function bulkCreateAttendance(data) {
  const {
    school_id,
    class_id,
    section_id,
    attendance_date,
    students,
    marked_by,
  } = data;

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const studentIds = students.map((s) => s.student_id);

    // 1here we  Get already marked attendance in ONE query
    const [existingRows] = await connection.query(
      `SELECT student_id
       FROM student_attendance
       WHERE school_id = ?
         AND attendance_date = ?
         AND student_id IN (?)`,
      [school_id, attendance_date, studentIds],
    );

    const existingSet = new Set(existingRows.map((r) => r.student_id));

    const successful = [];
    const failed = [];
    const errors = [];

    // here we Insert only new attendance
    for (const student of students) {
      if (existingSet.has(student.student_id)) {
        failed.push(student.student_id);
        errors.push({
          student_id: student.student_id,
          reason: "Attendance already marked",
        });
        continue;
      }

      try {
        const [result] = await connection.query(
          `INSERT INTO student_attendance
           (school_id, student_id, class_id, section_id,
            attendance_date, status, remarks, marked_by, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
          [
            school_id,
            student.student_id,
            class_id,
            section_id,
            attendance_date,
            student.status,
            student.remarks || null,
            marked_by,
          ],
        );

        successful.push({
          student_id: student.student_id,
          attendance_id: result.insertId,
        });
      } catch (err) {
        failed.push(student.student_id);
        errors.push({
          student_id: student.student_id,
          reason: err.message,
        });
      }
    }

    await connection.commit();

    return {
      total: students.length,
      successful: successful.length,
      failed: failed.length,
      successfulInserts: successful,
      errors,
      message: `${successful.length} out of ${students.length} attendance records saved`,
    };
  } catch (error) {
    await connection.rollback();
    throw new Error(error.message);
  } finally {
    connection.release();
  }
}

export async function getClassSectionInfo(class_id, section_id) {
  const [rows] = await db.query(
    `SELECT c.class_name, s.section_name
     FROM classes c
     JOIN sections s ON s.section_id = ?
     WHERE c.class_id = ?`,
    [section_id, class_id],
  );
  return rows[0] || null;
}

export async function getStudentsByClassSection(
  school_id,
  class_id,
  section_id,
) {
  const [rows] = await db.query(
    `SELECT 
      s.student_id,
      s.roll_no,
      u.name
     FROM students s
     join users u on u.user_id = s.user_id
     WHERE s.school_id = ? 
       AND s.class_id = ? 
       AND s.section_id = ?
       AND s.status = 1
     ORDER BY s.roll_no ASC`,
    [school_id, class_id, section_id],
  );
  return rows;
}

export async function bulkUpdateAttendance(data) {
  const { school_id, attendance_date, students, marked_by } = data;

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const studentIds = students.map((s) => s.student_id);

    const [existingRows] = await connection.query(
      `SELECT student_id
       FROM student_attendance
       WHERE school_id = ?
         AND attendance_date = ?
         AND student_id IN (?)`,
      [school_id, attendance_date, studentIds],
    );

    const existingSet = new Set(existingRows.map((r) => r.student_id));

    let updated = 0;
    let skipped = 0;
    const errors = [];

    for (const student of students) {
      // here we check attendance must already exist
      if (!existingSet.has(student.student_id)) {
        skipped++;
        errors.push({
          student_id: student.student_id,
          reason: "Attendance record not found",
        });
        continue;
      }

      const fields = [];
      const values = [];

      //here we do  PATCH-style updates
      if (student.status !== undefined) {
        fields.push("status = ?");
        values.push(student.status);
      }

      if (student.remarks !== undefined) {
        fields.push("remarks = ?");
        values.push(student.remarks);
      }

      // here if nothing to update
      if (fields.length === 0) {
        skipped++;
        continue;
      }

      fields.push("marked_by = ?");
      values.push(marked_by);

      await connection.query(
        `UPDATE student_attendance
         SET ${fields.join(", ")}
         WHERE school_id = ?
           AND student_id = ?
           AND attendance_date = ?`,
        [...values, school_id, student.student_id, attendance_date],
      );

      updated++;
    }

    await connection.commit();

    return {
      total: students.length,
      updated,
      skipped,
      errors,
      message: `${updated} attendance records updated successfully`,
    };
  } catch (error) {
    await connection.rollback();
    throw new Error(error.message);
  } finally {
    connection.release();
  }
}

//not using currently
export async function getAttendanceByDate(class_id, section_id, date) {
  const [rows] = await db.query(
    `SELECT 
      attendance_id,
      student_id,
      status,
      remarks
     FROM student_attendance
     WHERE class_id = ? 
       AND section_id = ? 
       AND attendance_date = ?`,
    [class_id, section_id, date],
  );
  return rows;
}

export async function getAttendance(school_id, filters) {
  let query = `
    SELECT sa.*, s.admission_no, u.name AS student_name
    FROM student_attendance sa
    JOIN students s ON s.student_id = sa.student_id
    JOIN users u ON u.user_id = s.user_id
    WHERE sa.school_id = ?
  `;
  const params = [school_id];

  if (filters.class_id) {
    query += " AND sa.class_id = ?";
    params.push(filters.class_id);
  }

  if (filters.section_id) {
    query += " AND sa.section_id = ?";
    params.push(filters.section_id);
  }

  if (filters.attendance_date) {
    query += " AND sa.attendance_date = ?";
    params.push(filters.attendance_date);
  }

  query += " ORDER BY sa.attendance_date DESC";

  const [rows] = await db.query(query, params);
  return rows;
}

export async function updateAttendance(attendance_id, school_id, data) {
  const [result] = await db.query(
    `UPDATE student_attendance
     SET status = ?, remarks = ?
     WHERE attendance_id = ? AND school_id = ?`,
    [data.status, data.remarks || null, attendance_id, school_id],
  );

  return result.affectedRows > 0;
}

export async function deleteAttendance(attendance_id, school_id) {
  const [result] = await db.query(
    `DELETE FROM student_attendance
     WHERE attendance_id = ? AND school_id = ?`,
    [attendance_id, school_id],
  );

  return result.affectedRows > 0;
}

export async function checkTeacherAttendanceExists(
  teacher_id,
  attendance_date,
) {
  const [rows] = await db.query(
    `SELECT attendance_id
     FROM teacher_attendance
     WHERE teacher_id = ? AND attendance_date = ?`,
    [teacher_id, attendance_date],
  );
  return rows.length > 0;
}

export async function createTeacherAttendance(data) {
  const [result] = await db.query(
    `INSERT INTO teacher_attendance
     (school_id, teacher_id, attendance_date, status, remarks, marked_by)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      data.school_id,
      data.teacher_id,
      data.attendance_date,
      data.status,
      data.remarks || null,
      data.marked_by,
    ],
  );

  return { attendance_id: result.insertId };
}

export async function getTeacherAttendance(school_id, filters) {
  let query = `
    SELECT 
      ta.attendance_id,
      ta.attendance_date,
      ta.status,
      ta.remarks,
      t.teacher_id,
      u.name AS teacher_name,
      t.father_name
    FROM teacher_attendance ta
    JOIN teachers t ON t.teacher_id = ta.teacher_id
    JOIN users u ON u.user_id = t.user_id
    WHERE ta.school_id = ?
      AND ta.attendance_date = ?
  `;

  const params = [school_id, filters.attendance_date];

  if (filters.teacher_id) {
    query += " AND ta.teacher_id = ?";
    params.push(filters.teacher_id);
  }

  query += " ORDER BY u.name ASC";

  const [rows] = await db.query(query, params);
  return rows;
}

export async function updateTeacherAttendance(attendance_id, school_id, data) {
  const [result] = await db.query(
    `UPDATE teacher_attendance
     SET status = ?, remarks = ?
     WHERE attendance_id = ? AND school_id = ?`,
    [data.status, data.remarks || null, attendance_id, school_id],
  );

  return result.affectedRows > 0;
}

export async function deleteTeacherAttendance(attendance_id, school_id) {
  const [result] = await db.query(
    `DELETE FROM teacher_attendance
     WHERE attendance_id = ? AND school_id = ?`,
    [attendance_id, school_id],
  );

  return result.affectedRows > 0;
}

export async function checkAccountantAttendanceExists(
  accountant_id,
  attendance_date,
) {
  const [rows] = await db.query(
    `SELECT attendance_id
     FROM accountant_attendance
     WHERE accountant_id = ? AND attendance_date = ?`,
    [accountant_id, attendance_date],
  );
  return rows.length > 0;
}

export async function createAccountantAttendance(data) {
  const [result] = await db.query(
    `INSERT INTO accountant_attendance
     (school_id, accountant_id, attendance_date, status, remarks, marked_by)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      data.school_id,
      data.accountant_id,
      data.attendance_date,
      data.status,
      data.remarks || null,
      data.marked_by,
    ],
  );

  return { attendance_id: result.insertId };
}

export async function getAccountantAttendance(school_id, filters) {
  let query = `
    SELECT 
      aa.attendance_id,
      aa.attendance_date,
      aa.status,
      aa.remarks,
      a.accountant_id,
      u.name AS accountant_name,
      a.father_name
    FROM accountant_attendance aa
    JOIN accountants a ON a.accountant_id = aa.accountant_id
    JOIN users u ON u.user_id = a.user_id
    WHERE aa.school_id = ?
      AND aa.attendance_date = ?
  `;

  const params = [school_id, filters.attendance_date];

  if (filters.accountant_id) {
    query += " AND aa.accountant_id = ?";
    params.push(filters.accountant_id);
  }

  query += " ORDER BY u.name ASC";

  const [rows] = await db.query(query, params);
  return rows;
}

export async function updateAccountantAttendance(
  attendance_id,
  school_id,
  data,
) {
  const [result] = await db.query(
    `UPDATE accountant_attendance
     SET status = ?, remarks = ?
     WHERE attendance_id = ? AND school_id = ?`,
    [data.status, data.remarks || null, attendance_id, school_id],
  );

  return result.affectedRows > 0;
}

export async function deleteAccountantAttendance(attendance_id, school_id) {
  const [result] = await db.query(
    `DELETE FROM accountant_attendance
     WHERE attendance_id = ? AND school_id = ?`,
    [attendance_id, school_id],
  );

  return result.affectedRows > 0;
}

export async function getAllClassListById(school_id) {
  const [rows] = await db.query(
    `SELECT class_id, class_name
     FROM classes
     WHERE school_id = ? AND status = 1
     ORDER BY class_name ASC`,
    [school_id],
  );

  return rows;
}

export async function getStudentsByClassSectionForAttendance(
  school_id,
  class_id,
  section_id,
  date,
) {
  const query = `
    SELECT
      sa.attendance_id,
      s.student_id,
      s.admission_no,
      s.roll_no,
      u.name AS student_name,
      s.father_name,
      u.user_email,
      sa.created_at AS marked_at
    FROM students s
    INNER JOIN users u ON s.user_id = u.user_id
    INNER JOIN classes c ON s.class_id = c.class_id
    INNER JOIN sections sec ON s.section_id = sec.section_id
    INNER JOIN student_attendance sa 
      ON s.student_id = sa.student_id 
      AND sa.attendance_date = ?
    WHERE 
      s.school_id = ?
      AND s.class_id = ?
      AND s.section_id = ?
      AND s.status = 1
    ORDER BY u.name ASC
  `;

  const [students] = await db.query(query, [
    date,
    school_id,
    class_id,
    section_id,
  ]);
  return students;
}

export async function createFeeHead(data) {
  const query = `
    INSERT INTO fee_heads 
      (school_id, head_name, head_code, description, is_mandatory, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `;

  const [result] = await db.query(query, [
    data.school_id,
    data.head_name,
    data.head_code || null,
    data.description || null,
    data.is_mandatory || 0,
    data.status || 1,
  ]);

  return result.insertId;
}

export async function findFeeHeadsBySchool(school_id) {
  let query = `
    SELECT 
      fee_head_id,
      school_id,
      head_name,
      description,
      status
    FROM fee_heads
    WHERE school_id = ? AND deleted_at IS NULL 
  `;

  // if (!includeInactive) {
  //   query += ` AND status = 1`;
  // }

  query += `ORDER BY head_name ASC`;

  const [rows] = await db.query(query, [school_id]);
  return rows;
}

export async function findFeeHeadById(fee_head_id, school_id) {
  const query = `
    SELECT 
      fee_head_id,
      school_id,
      head_name,
      description,
      status
    FROM fee_heads
    WHERE fee_head_id = ? AND school_id = ? AND deleted_at IS NULL AND status = 1
  `;

  const [rows] = await db.query(query, [fee_head_id, school_id]);
  return rows[0] || null;
}

export async function feeHeadNameExists(school_id, head_name, excludeId = null) {
  let query = `
    SELECT fee_head_id 
    FROM fee_heads 
    WHERE school_id = ? AND head_name = ? 
  `;
  
  const params = [school_id, head_name];
  
  if (excludeId) {
    query += ` AND fee_head_id != ?`;
    params.push(excludeId);
  }
  
  const [rows] = await db.query(query, params);
  return rows.length > 0;
}

//to handle soft delete removed this 
//WHERE school_id = ? AND head_code = ? AND deleted_at IS NULL

export async function feeHeadCodeExists(
  school_id,
  head_code,
  excludeId = null,
) {
  if (!head_code) return false;

  let query = `
    SELECT fee_head_id 
    FROM fee_heads 
    WHERE school_id = ? AND head_code = ?
  `;

  const params = [school_id, head_code];

  if (excludeId) {
    query += ` AND fee_head_id != ?`;
    params.push(excludeId);
  }

  const [rows] = await db.query(query, params);
  return rows.length > 0;
}

export async function updateFeeHead(fee_head_id, school_id, data) {
  const query = `
    UPDATE fee_heads 
    SET 
      head_name = ?,
      head_code = ?,
      description = ?,
      is_mandatory = ?,
      status = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE fee_head_id = ? AND school_id = ? AND deleted_at IS NULL
  `;

  const [result] = await db.query(query, [
    data.head_name,
    data.head_code || null,
    data.description || null,
    data.is_mandatory,
    data.status,
    fee_head_id,
    school_id,
  ]);

  return result.affectedRows > 0;
}

export async function softDeleteFeeHead(fee_head_id, school_id) {
  const query = `
    UPDATE fee_heads 
    SET status = 0, deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
    WHERE fee_head_id = ? AND school_id = ? AND deleted_at IS NULL
  `;

  const [result] = await db.query(query, [fee_head_id, school_id]);
  return result.affectedRows > 0;
}

// here we Check if fee head is in use
export async function isFeeHeadInUse(fee_head_id, school_id) {
  const query = `
    SELECT COUNT(*) as count 
    FROM fees 
    WHERE fee_head_id = ? AND school_id = ? AND deleted_at IS NULL
  `;

  const [rows] = await db.query(query, [fee_head_id, school_id]);
  return rows[0].count > 0;
}

export async function createFineRule(data) {
  const query = `
    INSERT INTO fine_rules 
      (school_id, rule_name, fine_type, fine_amount, grace_period_days, 
       max_fine_cap, applicable_to, fee_head_id, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const [result] = await db.query(query, [
    data.school_id,
    data.rule_name,
    data.fine_type,
    data.fine_amount,
    data.grace_period_days || 0,
    data.max_fine_cap || null,
    data.applicable_to || "all_fees",
    data.fee_head_id || null,
    data.status || 1,
  ]);

  return result.insertId;
}

//here we get all fine rules for a school
export async function findFineRulesBySchool(
  school_id,
  includeInactive = false,
) {
  let query = `
    SELECT 
      fr.fine_rule_id,
      fr.school_id,
      fr.rule_name,
      fr.fine_type,
      fr.fine_amount,
      fr.grace_period_days,
      fr.max_fine_cap,
      fr.applicable_to,
      fr.fee_head_id,
      fh.head_name as fee_head_name,
      fr.status
    FROM fine_rules fr
    LEFT JOIN fee_heads fh ON fr.fee_head_id = fh.fee_head_id
    WHERE fr.school_id = ? AND fr.deleted_at IS NULL
  `;

  if (!includeInactive) {
    query += ` AND fr.status = 1`;
  }

  query += ` ORDER BY fr.created_at DESC`;

  const [rows] = await db.query(query, [school_id]);
  return rows;
}

export async function findFineRuleById(fine_rule_id, school_id) {
  const query = `
    SELECT 
      fr.fine_rule_id,
      fr.school_id,
      fr.rule_name,
      fr.fine_type,
      fr.fine_amount,
      fr.grace_period_days,
      fr.max_fine_cap,
      fr.applicable_to,
      fr.fee_head_id,
      fh.head_name as fee_head_name,
      fr.status
    FROM fine_rules fr
    LEFT JOIN fee_heads fh ON fr.fee_head_id = fh.fee_head_id
    WHERE fr.fine_rule_id = ? AND fr.school_id = ? AND fr.deleted_at IS NULL AND fr.status = 1
  `;

  const [rows] = await db.query(query, [fine_rule_id, school_id]);
  return rows[0] || null;
}

export async function fineRuleNameExists(
  school_id,
  rule_name,
  excludeId = null,
) {
  let query = `
    SELECT fine_rule_id 
    FROM fine_rules 
    WHERE school_id = ? AND rule_name = ? AND deleted_at IS NULL
  `;

  const params = [school_id, rule_name];

  if (excludeId) {
    query += ` AND fine_rule_id != ?`;
    params.push(excludeId);
  }

  const [rows] = await db.query(query, params);
  return rows.length > 0;
}

export async function updateFineRule(fine_rule_id, school_id, data) {
  const query = `
    UPDATE fine_rules 
    SET 
      rule_name = ?,
      fine_type = ?,
      fine_amount = ?,
      grace_period_days = ?,
      max_fine_cap = ?,
      applicable_to = ?,
      fee_head_id = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE fine_rule_id = ? AND school_id = ? AND deleted_at IS NULL
  `;

  const [result] = await db.query(query, [
    data.rule_name,
    data.fine_type,
    data.fine_amount,
    data.grace_period_days,
    data.max_fine_cap || null,
    data.applicable_to,
    data.fee_head_id || null,
    fine_rule_id,
    school_id,
  ]);

  return result.affectedRows > 0;
}

export async function softDeleteFineRule(fine_rule_id, school_id) {
  const query = `
    UPDATE fine_rules 
    SET status = 0, deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
    WHERE fine_rule_id = ? AND school_id = ? AND deleted_at IS NULL
  `;

  const [result] = await db.query(query, [fine_rule_id, school_id]);
  return result.affectedRows > 0;
}

//***********************creating fee here*******************************
export async function createFee(data) {
  const query = `
    INSERT INTO fees 
      (school_id, class_id, fee_head_id, base_amount, fee_frequency, academic_year, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;

  const [result] = await db.query(query, [
    data.school_id,
    data.class_id,
    data.fee_head_id,
    data.base_amount,
    data.fee_frequency,
    data.academic_year,
    data.status || 1,
  ]);

  return result.insertId;
}

export async function findFeeById(fee_id, school_id) {
  const query = `
    SELECT 
      f.fee_id,
      f.school_id,
      f.class_id,
      f.fee_head_id,
      fh.head_name as fee_head_name,
      c.class_name,
      f.base_amount,
      f.fee_frequency,
      f.total_amount,
      f.academic_year,
      f.status,
      f.created_at,
      f.updated_at
    FROM fees f
    JOIN fee_heads fh ON f.fee_head_id = fh.fee_head_id
    JOIN classes c ON f.class_id = c.class_id
    WHERE f.fee_id = ? AND f.school_id = ? AND f.deleted_at IS NULL AND f.status = 1
  `;

  const [rows] = await db.query(query, [fee_id, school_id]);
  return rows[0] || null;
}

//here we  Check if fee already exists (duplicate check)
export async function feeExists(
  school_id,
  class_id,
  fee_head_id,
  academic_year,
  excludeId = null,
) {
  let query = `
    SELECT fee_id 
    FROM fees 
    WHERE school_id = ? 
      AND class_id = ? 
      AND fee_head_id = ? 
      AND academic_year = ? 
      AND deleted_at IS NULL
  `;

  const params = [school_id, class_id, fee_head_id, academic_year];

  if (excludeId) {
    query += ` AND fee_id != ?`;
    params.push(excludeId);
  }

  const [rows] = await db.query(query, params);
  return rows.length > 0;
}

//here we Get all fees for a school
export async function findFeesBySchool(school_id, filters = {}) {
  let query = `
    SELECT 
      f.fee_id,
      f.school_id,
      f.class_id,
      f.fee_head_id,
      fh.head_name as fee_head_name,
      c.class_name,
      f.base_amount,
      f.fee_frequency,
      f.total_amount,
      f.academic_year,
      f.status,
      f.created_at
    FROM fees f
    JOIN fee_heads fh ON f.fee_head_id = fh.fee_head_id
    JOIN classes c ON f.class_id = c.class_id
    WHERE f.school_id = ? AND f.deleted_at IS NULL
  `;

  const params = [school_id];

  if (filters.class_id) {
    query += ` AND f.class_id = ?`;
    params.push(filters.class_id);
  }

  if (filters.academic_year) {
    query += ` AND f.academic_year = ?`;
    params.push(filters.academic_year);
  }

  if (filters.fee_head_id) {
    query += ` AND f.fee_head_id = ?`;
    params.push(filters.fee_head_id);
  }

  if (filters.status !== undefined) {
    query += ` AND f.status = ?`;
    params.push(filters.status);
  }

  query += ` ORDER BY f.created_at DESC`;

  const [rows] = await db.query(query, params);
  return rows;
}

export async function softDeleteFee(fee_id, school_id) {
  const query = `
    UPDATE fees 
    SET 
      status = 0,
      updated_at = CURRENT_TIMESTAMP,
      deleted_at = NOW()
    WHERE fee_id = ? AND school_id = ? AND deleted_at IS NULL
  `;

  const [result] = await db.query(query, [fee_id, school_id]);
  return result.affectedRows > 0;
}

//Here we Check if fee is assigned to students
export async function isFeeAssigned(fee_id) {
  const query = `
    SELECT COUNT(*) as count 
    FROM student_fees 
    WHERE fee_id = ? AND  deleted_at IS NULL
  `;

  const [rows] = await db.query(query, [fee_id]);
  return rows[0].count > 0;
}

//******************creating feeInstallment here*********************************

//Here we Bulk create installments
export async function createInstallments(installments) {
  if (installments.length === 0) return;

  const query = `
    INSERT INTO fee_installments 
      (fee_id, installment_no, amount, start_due_date, end_due_date)
    VALUES ?
  `;

  const values = installments.map((inst) => [
    inst.fee_id,
    inst.installment_no,
    inst.amount,
    inst.start_due_date,
    inst.end_due_date,
  ]);

  const [result] = await db.query(query, [values]);
  return result.affectedRows;
}

//Here we Get installments by fee_id
export async function findInstallmentsByFeeId(fee_id) {
  const query = `
    SELECT 
      id,
      fee_id,
      installment_no,
      amount,
      start_due_date,
      end_due_date,
      created_at
    FROM fee_installments
    WHERE fee_id = ? AND deleted_at IS NULL
    ORDER BY installment_no ASC
  `;

  const [rows] = await db.query(query, [fee_id]);
  return rows;
}

//***************************Creating StudentFeeInstallment here ***************************

//Here we Bulk create student installments
export async function createStudentInstallments(installments) {
  if (installments.length === 0) return;

  const query = `
    INSERT INTO student_fee_installments 
      (student_fee_id, installment_no, amount, end_due_date, status)
    VALUES ?
  `;

  const values = installments.map((inst) => [
    inst.student_fee_id,
    inst.installment_no,
    inst.amount,
    inst.end_due_date,
    "pending",
  ]);

  const [result] = await db.query(query, [values]);
  return result.affectedRows;
}

//***************Here we creating student view fee model here for accountant side********************************

// Get available fees for class new created for new flow
export async function findAvailableFeesForClass(
  school_id,
  class_id,
  academic_year,
) {
  const query = `
    SELECT 
      f.fee_id,
      f.class_id,
      f.fee_head_id,
      fh.head_name,
      fh.is_mandatory,
      f.base_amount,
      f.fee_frequency,
      f.total_amount,
      f.academic_year,
      f.status
    FROM fees f
    JOIN fee_heads fh ON f.fee_head_id = fh.fee_head_id
    WHERE f.school_id = ? 
      AND f.class_id = ? 
      AND f.academic_year = ?
      AND f.status = 1
      AND f.deleted_at IS NULL
      AND fh.deleted_at IS NULL
    ORDER BY fh.is_mandatory DESC, fh.head_name ASC
  `;

  const [rows] = await db.query(query, [school_id, class_id, academic_year]);
  return rows;
}

//Here we Get student basic info
export async function getStudentInfo(student_id, school_id) {
  const query = `
    SELECT 
      s.student_id,
      s.father_name,
      s.mother_name,
      s.dob,
      s.address,
	    s.roll_no,
      u.name,
      s.admission_no,
      c.class_name,
      sec.section_name,
      s.class_id,
      s.section_id
    FROM students s
    JOIN users u ON s.user_id = u.user_id
    JOIN classes c ON s.class_id = c.class_id
    JOIN sections sec ON s.section_id = sec.section_id
    WHERE s.student_id = ? AND s.school_id = ? AND s.deleted_at IS NULL
  `;

  const [rows] = await db.query(query, [student_id, school_id]);
  return rows[0] || null;
}

//Here we Get student's assigned fees with details
export async function getStudentFees(
  class_id,
  section_id,
  student_id,
  academic_year = null,
) {
  let query = `
    SELECT 
      sf.id as student_fee_id,
      sf.student_id,
      sf.fee_id,
      sf.academic_year,
      sf.class_id,
      sf.assigned_amount,
      sf.paid_amount,
      sf.pending_amount,
      sf.status,
      sf.assigned_on,
      f.fee_head_id,
      fh.head_name as fee_head_name,
      f.base_amount,
      f.fee_frequency,
      c.class_name
    FROM student_fees sf
    JOIN students s ON sf.student_id = s.student_id
    JOIN fees f ON sf.fee_id = f.fee_id
    JOIN fee_heads fh ON f.fee_head_id = fh.fee_head_id
    JOIN classes c ON sf.class_id = c.class_id
    WHERE s.class_id = ? AND s.section_id = ? AND sf.student_id = ? AND sf.deleted_at IS NULL
  `;

  const params = [class_id, section_id, student_id];

  if (academic_year) {
    query += ` AND sf.academic_year = ?`;
    params.push(academic_year);
  }

  query += ` ORDER BY sf.academic_year DESC, fh.head_name ASC`;

  const [rows] = await db.query(query, params);
  return rows;
}

//Here we Get installments for a student fee
export async function getStudentFeeInstallments(student_fee_id) {
  const query = `
    SELECT 
      id,
      student_fee_id,
      installment_no,
      amount,
      start_due_date,
      end_due_date,
      status,
      paid_on,
      created_at
    FROM student_fee_installments
    WHERE student_fee_id = ? AND deleted_at IS NULL
    ORDER BY installment_no ASC
  `;

  const [rows] = await db.query(query, [student_fee_id]);
  return rows;
}

//Here we Get payment history for student
export async function getStudentPaymentHistory(student_id, limit = 10) {
  const query = `
    SELECT 
      p.payment_id,
      p.fee_id,
      p.student_fee_installment_id,  --  added this for new fine calculationl logic
      fh.head_name as fee_head_name,
      p.amount,
      p.fine_amount,
      p.payment_mode,
      p.status,
      p.transaction_ref,
      p.paid_on,
      sf.academic_year
    FROM payments p
    JOIN fees f ON p.fee_id = f.fee_id
    JOIN fee_heads fh ON f.fee_head_id = fh.fee_head_id
    LEFT JOIN student_fees sf ON sf.fee_id = f.fee_id AND sf.student_id = p.student_id
    WHERE p.student_id = ? AND p.status = 'success' AND p.deleted_at IS NULL
    ORDER BY p.paid_on DESC
    LIMIT ?
  `;

  const [rows] = await db.query(query, [student_id, limit]);
  return rows;
}

//////////////////////////////////new functions for transport fee
// Get student transport fees
export async function getStudentTransportFees(student_id, academic_year) {
  console.log("params:", student_id, academic_year);
  let query = `
    SELECT 
      stf.student_transport_fee_id,
      stf.student_transport_id,
      stf.student_id,
      stf.academic_year,
      stf.assigned_amount,
      stf.paid_amount,
      stf.pending_amount,
      stf.status,
      stf.assigned_on,
      stf.discontinued_on,
      tf.transport_fee_id,
      tf.base_amount,
      tf.fee_frequency,
      tf.total_amount,
      fh.head_name as fee_head_name,
      tr.route_name,
      trs.stop_name,
      trs.distance_km
    FROM student_transport_fees stf
    JOIN transport_fees tf ON stf.transport_fee_id = tf.transport_fee_id
    JOIN fee_heads fh ON tf.fee_head_id = fh.fee_head_id
    JOIN student_transport st ON stf.student_transport_id = st.student_transport_id
    JOIN transport_routes tr ON st.transport_route_id = tr.transport_route_id
    JOIN transport_route_stops trs ON st.transport_route_stop_id = trs.transport_route_stop_id
    WHERE stf.student_id = ? AND stf.deleted_at IS NULL
  `;

  const params = [student_id];

  if (academic_year) {
    query += ` AND stf.academic_year = ?`;
    params.push(academic_year);
  }

  query += ` ORDER BY stf.academic_year DESC`;

  const [rows] = await db.query(query, params);
  console.log("transport fees rows:", rows);
  return rows;
}

// Get transport installments
export async function getStudentTransportInstallments(
  student_transport_fee_id,
) {
  const query = `
    SELECT 
      student_transport_installment_id,
      student_transport_fee_id,
      installment_no,
      amount,
      start_due_date,
      end_due_date,
      due_date,
      status,
      paid_on,
      created_at
    FROM student_transport_installments
    WHERE student_transport_fee_id = ? AND deleted_at IS NULL
    ORDER BY installment_no ASC
  `;

  const [rows] = await db.query(query, [student_transport_fee_id]);
  return rows;
}

// Get transport payment history
export async function getStudentTransportPaymentHistory(student_id) {
  const query = `
    SELECT 
      p.payment_id,
      fh.head_name as fee_head_name,
      trs.stop_name,
      tr.route_name,
      p.amount,
      p.fine_amount,
      p.payment_mode,
      p.status,
      p.transaction_ref,
      p.paid_on,
      stf.academic_year
    FROM payments p
    JOIN student_transport_installments sti 
      ON p.student_transport_installment_id = sti.student_transport_installment_id
    JOIN student_transport_fees stf 
      ON sti.student_transport_fee_id = stf.student_transport_fee_id
    JOIN transport_fees tf ON stf.transport_fee_id = tf.transport_fee_id
    JOIN fee_heads fh ON tf.fee_head_id = fh.fee_head_id
    JOIN student_transport st ON stf.student_transport_id = st.student_transport_id
    JOIN transport_routes tr ON st.transport_route_id = tr.transport_route_id
    JOIN transport_route_stops trs ON st.transport_route_stop_id = trs.transport_route_stop_id
    WHERE p.student_id = ? 
      AND p.student_transport_installment_id IS NOT NULL
      AND p.status = 'success' 
      AND p.deleted_at IS NULL
    ORDER BY p.paid_on DESC
    LIMIT 10
  `;

  const [rows] = await db.query(query, [student_id]);
  return rows;
}

//******************************here we take offline payment**********************

export async function getInstallmentWithFeeDetails(
  student_fee_installment_id,
  school_id,
) {
  const query = `
    SELECT 
      sfi.id,
      sfi.student_fee_id,
      sfi.installment_no,
      sfi.amount,
      sfi.start_due_date,
      sfi.end_due_date,
      sfi.status,
      sf.student_id,
      sf.fee_id,
      sf.academic_year,
      f.school_id,
      f.fee_head_id,
      fh.head_name as fee_head_name
    FROM student_fee_installments sfi
    JOIN student_fees sf ON sfi.student_fee_id = sf.id
    JOIN fees f ON sf.fee_id = f.fee_id
    JOIN fee_heads fh ON f.fee_head_id = fh.fee_head_id
    WHERE sfi.id = ? 
      AND f.school_id = ?
      AND sfi.deleted_at IS NULL
  `;

  const [rows] = await db.query(query, [student_fee_installment_id, school_id]);
  return rows[0] || null;
}

//Here we do  Update installment status
export async function updateInstallmentStatusOffline(
  student_fee_installment_id,
) {
  const query = `
    UPDATE student_fee_installments 
    SET 
      status = 'paid',
      paid_on = CURRENT_TIMESTAMP,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `;

  const [result] = await db.query(query, [student_fee_installment_id]);
  return result.affectedRows > 0;
}

//Here we Update student_fees paid amount
export async function updateStudentFeePaidAmountOffline(
  student_fee_id,
  amount,
) {
  const query = `
    UPDATE student_fees 
    SET 
      paid_amount = paid_amount + ?,
      status = CASE 
        WHEN (paid_amount + ?) >= assigned_amount THEN 'paid'
        WHEN (paid_amount + ?) > 0 THEN 'partial'
        ELSE 'pending'
      END,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `;

  const [result] = await db.query(query, [
    amount,
    amount,
    amount,
    student_fee_id,
  ]);
  return result.affectedRows > 0;
}

//here we Generate receipt number
export async function generateReceiptNumber(school_id) {
  const year = new Date().getFullYear();

  const query = `
    SELECT COUNT(*) as count 
    FROM payments 
    WHERE school_id = ? 
      AND YEAR(created_at) = ?
  `;

  const [rows] = await db.query(query, [school_id, year]);
  const count = rows[0].count + 1;

  return `RCP/${year}/${String(count).padStart(6, "0")}`;
}

// here we get payment details for receipt
export async function getPaymentReceiptData(payment_id) {
  const query = `
    SELECT 
      p.payment_id,
      p.amount,
      p.fine_amount,
      p.payment_mode,
      p.status,
      p.transaction_ref,
      p.paid_on,
      p.cheque_number,
      p.cheque_date,
      p.bank_name,
      p.remarks,
      p.created_at,
      
      -- Student info
      s.student_id,
      u.name as student_name,
      s.admission_no,
      c.class_name,
      sec.section_name,
      
      -- Fee info
      f.fee_id,
      fh.head_name as fee_head_name,
      sf.academic_year,
      
      -- Installment info
      sfi.installment_no,
      sfi.end_due_date,
      
      -- School info
      sch.school_name,
      sch.address as school_address,
      sch.phone as school_phone,
      sch.email as school_email
      
    FROM payments p
    JOIN students s ON p.student_id = s.student_id
    JOIN users u ON s.user_id = u.user_id
    JOIN classes c ON s.class_id = c.class_id
    JOIN sections sec ON s.section_id = sec.section_id
    JOIN fees f ON p.fee_id = f.fee_id
    JOIN fee_heads fh ON f.fee_head_id = fh.fee_head_id
    JOIN student_fees sf ON sf.student_id = s.student_id AND sf.fee_id = f.fee_id
    LEFT JOIN student_fee_installments sfi ON p.student_fee_installment_id = sfi.id
    JOIN schools sch ON p.school_id = sch.school_id
    
    WHERE p.payment_id = ? AND p.deleted_at IS NULL
  `;

  const [rows] = await db.query(query, [payment_id]);
  return rows[0] || null;
}

//here we Generate receipt number (if not generated during payment)
export async function getReceiptNumber(payment_id) {
  //here we Check if receipt number already exists in a receipts table
  // Or generate based on payment_id and date
  const data = await getPaymentReceiptData(payment_id);

  if (!data) return null;

  const year = new Date(data.paid_on).getFullYear();
  const paddedId = String(payment_id).padStart(6, "0");

  return `RCP/${year}/${paddedId}`;
}

export async function getStudentBasicCheck(
  school_id,
  student_id,
  class_id,
  section_id,
) {
  const [rows] = await db.query(
    `
    SELECT s.student_id, s.admission_no, u.name
    FROM students s
    JOIN users u ON u.user_id = s.user_id
    WHERE s.school_id = ?
      AND s.student_id = ?
      AND s.class_id = ?
      AND s.section_id = ?
      AND s.status = 1
    `,
    [school_id, student_id, class_id, section_id],
  );

  return rows[0];
}

export async function getStudentInstallments(student_id, academic_year) {
  const [rows] = await db.query(
    `
    SELECT
      sfi.id,
      MONTHNAME(sfi.end_due_date) AS month_name,     
      sfi.start_due_date,                          
      sfi.end_due_date,                            
      sfi.amount,
      sfi.status,
      sfi.paid_on,
      p.payment_mode
    FROM student_fee_installments sfi
    JOIN student_fees sf ON sf.id = sfi.student_fee_id
    LEFT JOIN payments p
      ON p.student_fee_installment_id = sfi.id
      AND p.status = 'success'
    WHERE sf.student_id = ?
      AND sf.academic_year = ?
      AND sfi.deleted_at IS NULL
    ORDER BY sfi.end_due_date ASC                    
    `,
    [student_id, academic_year],
  );

  return rows;
}

// export async function findPaymentWithDetails(payment_id, school_id) {
//   const query = `
//     SELECT
//       p.payment_id,
//       p.amount,
//       p.fine_amount,
//       p.payment_mode,
//       p.transaction_ref,
//       p.payment_gateway,
//       p.paid_on,
//       p.status,
//       p.remarks,

//       -- Student details
//       u.name as student_name,
//       s.admission_no,
//       c.class_name,
//       sec.section_name,

//       -- Fee details
//       fh.head_name as fee_head_name,
//       sf.academic_year,

//       -- Installment details (optional)
//       sfi.installment_no,
//       sfi.start_due_date,
//       sfi.end_due_date,

//       -- School details
//       sch.school_name,
//       sch.address as school_address,
//       sch.phone as school_phone,
//       sch.email as school_email

//     FROM payments p

//     -- Join student tables
//     JOIN students s ON p.student_id = s.student_id
//     JOIN users u ON s.user_id = u.user_id
//     JOIN classes c ON s.class_id = c.class_id
//     JOIN sections sec ON s.section_id = sec.section_id

//     -- Join fee tables
//     JOIN fees f ON p.fee_id = f.fee_id
//     JOIN fee_heads fh ON f.fee_head_id = fh.fee_head_id

//     -- Join student_fees for academic year
//     JOIN student_fees sf ON sf.fee_id = f.fee_id
//       AND sf.student_id = s.student_id

//     -- Join installment (optional)
//     LEFT JOIN student_fee_installments sfi
//       ON p.student_fee_installment_id = sfi.id

//     -- Join school
//     JOIN schools sch ON p.school_id = sch.school_id

//     WHERE p.payment_id = ?
//       AND p.school_id = ?
//       AND p.deleted_at IS NULL

//     LIMIT 1
//   `;

//   try {
//     const [rows] = await db.query(query, [payment_id, school_id]);
//     return rows[0] || null;
//   } catch (error) {
//     console.error('Error in findPaymentWithDetails:', error);
//     throw error;
//   }
// }

//////////////////////here fee dicontinues service****************************************

export async function getStudentFeeById(
  student_fee_id,
  student_id,
  connection = null,
) {
  const conn = connection || (await db.getConnection());

  try {
    const [rows] = await conn.query(
      `
            SELECT 
                sf.id,
                sf.student_id,
                sf.fee_id,
                sf.academic_year,
                sf.class_id,
                sf.assigned_amount,
                sf.paid_amount,
                sf.pending_amount,
                sf.status,
                sf.discontinued_on,
                sf.discontinue_reason,
                s.school_id,
                fh.head_name AS fee_head_name
            FROM student_fees sf
            JOIN students s ON sf.student_id = s.student_id
            JOIN fees f ON sf.fee_id = f.fee_id
            JOIN fee_heads fh ON f.fee_head_id = fh.fee_head_id
            WHERE sf.id = ?
              AND sf.student_id = ?
              AND sf.deleted_at IS NULL
            `,
      [student_fee_id, student_id],
    );

    return rows.length ? rows[0] : null;
  } finally {
    if (!connection) conn.release();
  }
}

//here we Get all installments of a student fee

// export async function getInstallmentsByStudentFeeId(
//   student_fee_id,
//   connection = null,
// ) {
//   const conn = connection || (await db.getConnection());

//   try {
//     const [rows] = await conn.query(
//       `
//             SELECT
//                 id,
//                 student_fee_id,
//                 installment_no,
//                 amount,
//                 due_date,
//                 status,
//                 paid_on
//             FROM student_fee_installments
//             WHERE student_fee_id = ?
//               AND deleted_at IS NULL
//             ORDER BY installment_no ASC
//             `,
//       [student_fee_id],
//     );

//     return rows;
//   } finally {
//     if (!connection) conn.release();
//   }
// }
export async function getInstallmentsByStudentFeeId(student_fee_id) {
  const query = `
    SELECT 
      id,
      student_fee_id,
      installment_no,
      amount,
      start_due_date, 
      end_due_date,    
      status,
      paid_on,
      created_at,
      updated_at
    FROM student_fee_installments
    WHERE student_fee_id = ?
      AND deleted_at IS NULL
    ORDER BY installment_no ASC
  `;

  const [rows] = await db.query(query, [student_fee_id]);
  return rows;
}

//here we do status waived  pending / overdue installments from discontinue date
//here we waived only those unpaid installments which are comes after discontinue date
export async function waiveInstallments(
  student_fee_id,
  discontinued_on,
  connection = null,
) {
  const conn = connection || (await db.getConnection());

  try {
    const [result] = await conn.query(
      `
            UPDATE student_fee_installments
            SET 
                status = 'waived',
                updated_at = CURRENT_TIMESTAMP
            WHERE student_fee_id = ?
              AND status IN ('pending','overdue')
              AND end_due_date  >= ?
              AND deleted_at IS NULL
            `,
      [student_fee_id, discontinued_on],
    );

    return result.affectedRows;
  } finally {
    if (!connection) conn.release();
  }
}

export async function discontinueStudentFee(data, connection = null) {
  const conn = connection || (await db.getConnection());
  const { student_fee_id, discontinued_on, discontinue_reason, status } = data;

  try {
    const [result] = await conn.query(
      `
            UPDATE student_fees
            SET
                discontinued_on = ?,
                discontinue_reason = ?,
                status = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
            `,
      [discontinued_on, discontinue_reason, status, student_fee_id],
    );

    return result.affectedRows;
  } finally {
    if (!connection) conn.release();
  }
}

///////////////////////////exam models///////////////////////////////////////////////////////////

export async function checkExamTypeExists(school_id, type_name) {
  const [rows] = await db.query(
    `SELECT exam_type_id 
     FROM exam_types 
     WHERE school_id = ? AND type_name = ?`,
    [school_id, type_name],
  );

  return rows.length > 0;
}

export async function createExamType(data) {
  const {
    school_id,
    type_name,
    description,
    weightage_percentage,
    display_order,
    status,
  } = data;

  const [result] = await db.query(
    `INSERT INTO exam_types
     (school_id, type_name, description, weightage_percentage, display_order, status)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      school_id,
      type_name,
      description || null,
      weightage_percentage || null,
      display_order || 0,
      status ?? 1,
    ],
  );

  return { exam_type_id: result.insertId };
}

export async function getExamTypesBySchool(school_id) {
  const [rows] = await db.query(
    `SELECT exam_type_id, type_name, description,
            weightage_percentage, display_order, status
     FROM exam_types
     WHERE school_id = ?
     ORDER BY display_order ASC`,
    [school_id],
  );

  return rows;
}

export async function getExamTypeById(exam_type_id, school_id) {
  const [rows] = await db.query(
    `SELECT exam_type_id
     FROM exam_types
     WHERE exam_type_id = ? AND school_id = ?`,
    [exam_type_id, school_id],
  );

  return rows[0];
}

export async function updateExamType({ school_id, exam_type_id, updateData }) {
  const fields = [];
  const values = [];

  for (const key in updateData) {
    fields.push(`${key} = ?`);
    values.push(updateData[key]);
  }

  values.push(school_id, exam_type_id);

  const [result] = await db.query(
    `UPDATE exam_types 
     SET ${fields.join(", ")}
     WHERE school_id = ? AND exam_type_id = ?`,
    values,
  );

  if (result.affectedRows === 0) {
    throw new Error("Exam type not found or no permission");
  }

  return result;
}

export async function deleteExamType(exam_type_id, school_id) {
  await db.query(
    `update exam_types set status = 0 , deleted_at = NOW()
     WHERE exam_type_id = ? AND school_id = ?`,
    [exam_type_id, school_id],
  );

  return true;
}

export async function createExam(data) {
  const [result] = await db.query(
    `INSERT INTO exams
     (school_id, exam_name, weightage_percentage, academic_year, start_date, end_date, result_date)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      data.school_id,
      data.exam_name,
      data.weightage_percentage || null,
      data.academic_year,
      data.start_date,
      data.end_date,
      data.result_date,
    ],
  );

  return { exam_id: result.insertId };
}

export async function getExams(filters) {
  let sql = `
    SELECT e.*
    FROM exams e
    WHERE e.school_id = ? AND e.deleted_at IS NULL
  `;
  const params = [filters.school_id];

  if (filters.academic_year) {
    sql += " AND e.academic_year = ?";
    params.push(filters.academic_year);
  }

  if (filters.status) {
    sql += " AND e.status = ?";
    params.push(filters.status);
  }

  sql += " ORDER BY e.start_date DESC";

  return (await db.query(sql, params))[0];
}

export async function updateExam({ school_id, exam_id, updateData }) {
  const fields = [];
  const values = [];

  for (const key in updateData) {
    fields.push(`${key} = ?`);
    values.push(updateData[key]);
  }

  values.push(school_id, exam_id);

  const [result] = await db.query(
    `UPDATE exams SET ${fields.join(", ")}
     WHERE school_id = ? AND exam_id = ?`,
    values,
  );

  if (result.affectedRows === 0) {
    throw new Error("Exam not found");
  }

  return true;
}

export async function deleteExam({ school_id, exam_id }) {
  const [result] = await db.query(
    `UPDATE exams
     SET status = 'cancelled', 
     deleted_at = CURRENT_TIMESTAMP
     WHERE school_id = ? AND exam_id = ?`,
    [school_id, exam_id],
  );

  if (result.affectedRows === 0) {
    throw new Error("Exam not found");
  }

  return true;
}

export async function createExamTimetable(data) {
  const [result] = await db.query(
    `INSERT INTO exam_timetable
     (school_id, exam_id, class_id, section_id, subject_id, exam_date, start_time, end_time,
      room_no, max_marks, min_passing_marks, instructions)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.school_id,
      data.exam_id,
      data.class_id,
      data.section_id,
      data.subject_id,
      data.exam_date,
      data.start_time,
      data.end_time,
      data.room_no,
      data.max_marks,
      data.min_passing_marks,
      data.instructions,
    ],
  );

  return { timetable_id: result.insertId };
}

export async function checkTimetableExists({
  school_id,
  exam_id,
  class_id,
  section_id,
  subject_id,
}) {
  const [rows] = await db.query(
    `SELECT 1 FROM exam_timetable
     WHERE school_id=? AND exam_id=? AND class_id=? AND section_id=? AND subject_id=?
     LIMIT 1`,
    [school_id, exam_id, class_id, section_id, subject_id],
  );
  return rows.length > 0;
}

export async function checkTimeOverlap({
  school_id,
  exam_id,
  class_id,
  section_id,
  exam_date,
  start_time,
  end_time,
}) {
  const [rows] = await db.query(
    `SELECT 1 FROM exam_timetable
     WHERE school_id=? AND exam_id=? AND class_id=? AND section_id=?
       AND exam_date=? AND status = 1
       AND (start_time < ? AND end_time > ?)
     LIMIT 1`,
    [school_id, exam_id, class_id, section_id, exam_date, end_time, start_time],
  );
  return rows.length > 0;
}

export async function getExamTimetable({
  school_id,
  exam_id,
  class_id,
  section_id,
}) {
  let sql = `
    SELECT et.*, s.subject_name
    FROM exam_timetable et
    JOIN subjects s ON s.subject_id = et.subject_id
    JOIN exams e ON e.exam_id = et.exam_id
    WHERE et.school_id = ?
    AND et.deleted_at IS NULL
  `;
  const params = [school_id];

  if (exam_id) {
    sql += " AND et.exam_id = ?";
    params.push(exam_id);
  }
  if (class_id) {
    sql += " AND et.class_id = ?";
    params.push(class_id);
  }
  if (section_id) {
    sql += " AND et.section_id = ?";
    params.push(section_id);
  }

  return (await db.query(sql, params))[0];
}

export async function updateExamTimetable({
  school_id,
  timetable_id,
  updateData,
}) {
  const fields = [];
  const values = [];

  for (const key in updateData) {
    fields.push(`${key} = ?`);
    values.push(updateData[key]);
  }

  values.push(school_id, timetable_id);

  const [result] = await db.query(
    `UPDATE exam_timetable et
     JOIN exams e ON e.exam_id = et.exam_id
     SET ${fields.join(", ")}
     WHERE e.school_id = ? AND et.timetable_id = ?`,
    values,
  );

  if (result.affectedRows === 0) {
    throw new Error("Timetable not found");
  }

  return true;
}

export async function deleteExamTimetable({ school_id, timetable_id }) {
  const [result] = await db.query(
    `UPDATE exam_timetable 
     SET status = 0, deleted_at = NOW()
     WHERE school_id = ? 
       AND timetable_id = ? 
       AND status = 1`,
    [school_id, timetable_id],
  );

  if (result.affectedRows === 0) {
    throw new Error("Timetable not found or already deleted");
  }

  return true;
}

export async function createExamMarks(data) {
  const [result] = await db.query(
    `INSERT INTO exam_marks
     (school_id, timetable_id, student_id, marks_obtained, is_absent, remarks, entered_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      data.school_id,
      data.timetable_id,
      data.student_id,
      data.marks_obtained,
      data.is_absent,
      data.remarks,
      data.entered_by,
    ],
  );

  return { mark_id: result.insertId };
}

export async function checkExamMarkExists({
  school_id,
  timetable_id,
  student_id,
}) {
  const [rows] = await db.query(
    `SELECT 1 FROM exam_marks
     WHERE school_id=? AND timetable_id=? AND student_id=?
     LIMIT 1`,
    [school_id, timetable_id, student_id],
  );
  return rows.length > 0;
}

export async function getExamMarks({
  school_id,
  exam_id,
  timetable_id,
  student_id,
  class_id,
  section_id,
}) {
  let sql = `
    SELECT em.*, u.name AS student_name,
    sub.subject_name
    FROM exam_marks em
    JOIN exam_timetable et ON et.timetable_id = em.timetable_id
    JOIN exams e ON e.exam_id = et.exam_id
    JOIN students s ON s.student_id = em.student_id
    JOIN subjects sub ON sub.subject_id = et.subject_id
    JOIN users u on u.user_id = s.user_id 
    WHERE e.school_id = ?
  `;
  const params = [school_id];

  if (exam_id) {
    sql += " AND et.exam_id = ?";
    params.push(exam_id);
  }
  if (timetable_id) {
    sql += " AND em.timetable_id = ?";
    params.push(timetable_id);
  }
  if (student_id) {
    sql += " AND em.student_id = ?";
    params.push(student_id);
  }
  if (class_id) {
    sql += " AND et.class_id = ?";
    params.push(class_id);
  }
  if (section_id) {
    sql += " AND et.section_id = ?";
    params.push(section_id);
  }

  return (await db.query(sql, params))[0];
}

export async function updateExamMarks({ school_id, mark_id, updateData }) {
  const fields = [];
  const values = [];

  for (const key in updateData) {
    fields.push(`${key} = ?`);
    values.push(updateData[key]);
  }

  values.push(school_id, mark_id);

  const [result] = await db.query(
    `UPDATE exam_marks em
     JOIN exam_timetable et ON et.timetable_id = em.timetable_id
     JOIN exams e ON e.exam_id = et.exam_id
     SET ${fields.join(", ")}
     WHERE e.school_id = ? AND em.mark_id = ?`,
    values,
  );

  if (result.affectedRows === 0) {
    throw new Error("Marks not found");
  }

  return true;
}

export async function deleteExamMarks({ school_id, mark_id }) {
  const [result] = await db.query(
    `update exam_marks set status = 0, deleted_at = NOW()
     WHERE school_id = ? AND mark_id = ? AND status = 1`,
    [school_id, mark_id],
  );

  if (result.affectedRows === 0) {
    throw new Error("Marks not found");
  }

  return true;
}

export async function getSchoolAdminProfile(schoolId) {
  const [rows] = await db.query(
    `
    SELECT 
      u.user_id,
      u.name,
      u.user_email,
      u.role,
      u.status AS user_status,
      
      sa.admin_id,
      sa.status AS admin_status,

      s.school_id,
      s.school_name AS school_
      s.email AS school_email,
      s.phone AS school_phone_number,
      s.address AS school_address

    FROM users u
    INNER JOIN school_admins sa 
      ON sa.user_id = u.user_id
    INNER JOIN schools s 
      ON s.school_id = sa.school_id

    WHERE u.school_id = ?
      AND u.role = 'school_admin'
      AND u.status = 1
      AND sa.status = 1
    `,
    [schoolId],
  );

  return rows[0];
}

///////////////////in-app notifications//////////////////////////// //////////////////////////////////////////

// ===================================================================
// NOTIFICATION MODEL - DATABASE QUERIES
// ===================================================================

/**
 * Create a notification
 */

//working for in-app
export const createNotification = async (
  connection,
  { school_id, sender_id, title, description },
) => {
  const query = `
    INSERT INTO notifications (school_id, sender_id, title, description)
    VALUES (?, ?, ?, ?)
  `;

  const [result] = await connection.query(query, [
    school_id,
    sender_id,
    title,
    description,
  ]);
  return result.insertId;
};

//for in-app and push both
// export const createNotification = async (
//   school_id,
//   sender_id,
//   title,
//   description
// ) => {
//   const query = `
//     INSERT INTO notifications (school_id, sender_id, title, description)
//     VALUES (?, ?, ?, ?)
//   `;

//   const [result] = await db.query(query, [
//     school_id,
//     sender_id,
//     title,
//     description,
//   ]);
//   return result.insertId;
// };

/**
 * Create notification targets
 */
export const createNotificationTargets = async (
  connection,
  { notification_id, school_id, targets },
) => {
  const values = targets.map((target) => [
    school_id,
    notification_id,
    target.target_type,
    target.target_user_id || null,
    target.class_id || null,
    target.section_id || null,
    target.role || null,
  ]);

  const query = `
    INSERT INTO notification_targets 
    (school_id, notification_id, target_type, target_user_id, class_id, section_id, role)
    VALUES ?
  `;

  const [result] = await connection.query(query, [values]);
  return result;
};

/**
 * Create notification recipients in bulk
 */
export const createNotificationRecipients = async (
  connection,
  { notification_id, school_id, recipient_ids },
) => {
  if (recipient_ids.length === 0) return;

  const values = recipient_ids.map((recipient_id) => [
    school_id,
    notification_id,
    recipient_id,
  ]);

  const query = `
    INSERT IGNORE INTO notification_recipients 
    (school_id, notification_id, recipient_id)
    VALUES ?
  `;

  const [result] = await connection.query(query, [values]);
  return result;
};

// ===================================================================
// GET RECIPIENTS BY TARGET TYPE
// ===================================================================

/**
 * Get individual recipient
 */
export const getIndividualRecipients = async (
  connection,
  { school_id, user_id },
) => {
  const query = `
    SELECT user_id
    FROM users
    WHERE school_id = ? AND user_id = ? AND status = 1
  `;

  const [rows] = await connection.query(query, [school_id, user_id]);
  return rows.map((row) => row.user_id);
};

/**
 * Get recipients by class and section
 */
export const getClassSectionRecipients = async (
  connection,
  { school_id, class_id, section_id },
) => {
  const query = `
    SELECT user_id
    FROM students
    WHERE school_id = ? 
      AND class_id = ? 
      AND section_id = ?
      AND status = 1
      AND deleted_at IS NULL
  `;

  const [rows] = await connection.query(query, [
    school_id,
    class_id,
    section_id,
  ]);
  return rows.map((row) => row.user_id);
};

/**
 * Get recipients by class (all sections)
 */
export const getClassRecipients = async (
  connection,
  { school_id, class_id },
) => {
  const query = `
    SELECT user_id
    FROM students
    WHERE school_id = ? 
      AND class_id = ?
      AND status = 1
      AND deleted_at IS NULL
  `;

  const [rows] = await connection.query(query, [school_id, class_id]);
  return rows.map((row) => row.user_id);
};

/**
 * Get recipients by role
 */
export const getRoleBasedRecipients = async (
  connection,
  { school_id, role },
) => {
  const query = `
    SELECT user_id
    FROM users
    WHERE school_id = ? 
      AND role = ?
      AND status = 1
  `;

  const [rows] = await connection.query(query, [school_id, role]);
  return rows.map((row) => row.user_id);
};

/**
 * Get all users in school (school-wide)
 */
export const getSchoolWideRecipients = async (connection, { school_id }) => {
  const query = `
    SELECT user_id
    FROM users
    WHERE school_id = ? AND status = 1
  `;

  const [rows] = await connection.query(query, [school_id]);
  return rows.map((row) => row.user_id);
};

// ===================================================================
// GET NOTIFICATIONS FOR USER
// ===================================================================

/**
 * Get notifications for logged-in user
 */
export const getMyNotifications = async ({
  recipient_id,
  school_id,
  limit,
  offset,
  is_read,
}) => {
  let query = `
    SELECT 
      n.notification_id,
      n.title,
      n.description,
      n.created_at,
      n.status,
      nr.is_read,
      nr.read_at,
      u.name AS sender_name,
      u.role AS sender_role,
       u.user_email AS sender_email
    FROM notification_recipients nr
    INNER JOIN notifications n ON nr.notification_id = n.notification_id
    INNER JOIN users u ON n.sender_id = u.user_id
    WHERE nr.recipient_id = ? 
      AND nr.school_id = ?
      AND n.deleted_at IS NULL
      AND n.status = 1
  `;

  const params = [recipient_id, school_id];

  if (is_read !== undefined) {
    query += ` AND nr.is_read = ?`;
    params.push(is_read);
  }

  query += ` ORDER BY n.created_at DESC LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  const [rows] = await db.query(query, params);
  return rows;
};

/**
 * Get total count of notifications for user
 */
export const getMyNotificationsCount = async ({
  recipient_id,
  school_id,
  is_read,
}) => {
  let query = `
    SELECT COUNT(*) AS total
    FROM notification_recipients nr
    INNER JOIN notifications n ON nr.notification_id = n.notification_id
    WHERE nr.recipient_id = ? 
      AND nr.school_id = ?
      AND n.deleted_at IS NULL
      AND n.status = 1
  `;

  const params = [recipient_id, school_id];

  if (is_read !== undefined) {
    query += ` AND nr.is_read = ?`;
    params.push(is_read);
  }

  const [rows] = await db.query(query, params);
  return rows[0].total;
};

/**
 * Get unread notification count
 */
export const getUnreadCount = async ({ recipient_id, school_id }) => {
  const query = `
    SELECT COUNT(*) AS unread_count
    FROM notification_recipients nr
    INNER JOIN notifications n ON nr.notification_id = n.notification_id
    WHERE nr.recipient_id = ? 
      AND nr.school_id = ?
      AND nr.is_read = 0
      AND n.deleted_at IS NULL
      AND n.status = 1
  `;

  const [rows] = await db.query(query, [recipient_id, school_id]);
  return rows[0].unread_count;
};

/**
 * Get single notification by ID for user
 */
export const getNotificationById = async ({
  notification_id,
  recipient_id,
  school_id,
}) => {
  const query = `
    SELECT 
      n.notification_id,
      n.title,
      n.description,
      n.created_at,
      n.status,
      nr.is_read,
      nr.read_at,
      u.name AS sender_name,
      u.role AS sender_role,
      u.user_email AS sender_email
    FROM notification_recipients nr
    INNER JOIN notifications n ON nr.notification_id = n.notification_id
    INNER JOIN users u ON n.sender_id = u.user_id
    WHERE n.notification_id = ?
      AND nr.recipient_id = ?
      AND nr.school_id = ?
      AND n.deleted_at IS NULL
  `;

  const [rows] = await db.query(query, [
    notification_id,
    recipient_id,
    school_id,
  ]);
  return rows[0] || null;
};

// ===================================================================
// MARK AS READs
// ===================================================================

/**
 * Mark notification as read
 */
export const markAsRead = async ({ notification_id, recipient_id }) => {
  const query = `
    UPDATE notification_recipients
    SET is_read = 1, read_at = CURRENT_TIMESTAMP
    WHERE notification_id = ? 
      AND recipient_id = ?
      AND is_read = 0
  `;

  const [result] = await db.query(query, [notification_id, recipient_id]);
  return result;
};

/**
 * Mark all notifications as read
 */
export const markAllAsRead = async ({ recipient_id, school_id }) => {
  const query = `
    UPDATE notification_recipients
    SET is_read = 1, read_at = CURRENT_TIMESTAMP
    WHERE recipient_id = ? 
      AND school_id = ?
      AND is_read = 0
  `;

  const [result] = await db.query(query, [recipient_id, school_id]);
  return result;
};

// ===================================================================
// UPDATE & DELETE NOTIFICATIONS
// ===================================================================

/**
 * Soft delete all notifications by sender
 */
export const deleteAllNotificationsBySender = async ({
  school_id,
  sender_id,
}) => {
  const query = `
    UPDATE notifications
    SET deleted_at = CURRENT_TIMESTAMP
    WHERE school_id = ?
      AND sender_id = ?
      AND deleted_at IS NULL
  `;

  const [result] = await db.query(query, [school_id, sender_id]);
  return result;
};

/**
 * Get notification by sender (for authorization)
 */
export const getNotificationBySender = async ({
  notification_id,
  school_id,
  sender_id,
}) => {
  const query = `
    SELECT notification_id
    FROM notifications
    WHERE notification_id = ?
      AND school_id = ?
      AND sender_id = ?
      AND deleted_at IS NULL
  `;

  const [rows] = await db.query(query, [notification_id, school_id, sender_id]);
  return rows[0] || null;
};

/**
 * Update notification
 */
export const updateNotification = async ({ notification_id, updateData }) => {
  const fields = Object.keys(updateData)
    .map((key) => `${key} = ?`)
    .join(", ");

  const values = Object.values(updateData);
  values.push(notification_id);

  const query = `
    UPDATE notifications
    SET ${fields}
    WHERE notification_id = ?
  `;

  const [result] = await db.query(query, values);
  return result;
};

/**
 * Soft delete notification
 */
export const deleteNotification = async ({ notification_id }) => {
  const query = `
    UPDATE notifications
    SET deleted_at = CURRENT_TIMESTAMP
    WHERE notification_id = ?
  `;

  const [result] = await db.query(query, [notification_id]);
  return result;
};

// ===================================================================
// GET NOTIFICATION RECIPIENTS (ADMIN VIEW)
// ===================================================================

/**
 * Get recipients of a notification
 */
export const getNotificationRecipients = async ({
  notification_id,
  school_id,
  limit,
  offset,
  is_read,
}) => {
  let query = `
    SELECT 
      u.user_id,
      u.name,
      u.user_email,
      u.role,
      nr.is_read,
      nr.read_at,
      nr.created_at AS sent_at
    FROM notification_recipients nr
    INNER JOIN users u ON nr.recipient_id = u.user_id
    WHERE nr.notification_id = ?
      AND nr.school_id = ?
  `;

  const params = [notification_id, school_id];

  if (is_read !== undefined) {
    query += ` AND nr.is_read = ?`;
    params.push(is_read);
  }

  query += ` ORDER BY nr.is_read ASC, u.name ASC LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  const [rows] = await db.query(query, params);
  return rows;
};

/**
 * Get recipients count
 */
export const getNotificationRecipientsCount = async ({
  notification_id,
  school_id,
  is_read,
}) => {
  let query = `
    SELECT COUNT(*) AS total
    FROM notification_recipients
    WHERE notification_id = ?
      AND school_id = ?
  `;

  const params = [notification_id, school_id];

  if (is_read !== undefined) {
    query += ` AND is_read = ?`;
    params.push(is_read);
  }

  const [rows] = await db.query(query, params);
  return rows[0].total;
};

/**
 * Get total recipients count for a notification
 */
//old
// export const getRecipientsCount = async (connection, notification_id) => {
//   const query = `
//     SELECT COUNT(*) AS count
//     FROM notification_recipients
//     WHERE notification_id = ?
//   `;

//   const conn = connection || db;
//   const [rows] = await conn.query(query, [notification_id]);
//   return rows[0].count;
// };

//new
export const getRecipientsCount = async (connection, notification_id) => {
  const query = `
    SELECT COUNT(*) AS count
    FROM notification_recipients
    WHERE notification_id = ?
  `;
  const [rows] = await connection.query(query, [notification_id]);
  return rows[0].count;
};

/**
 * Get read count for a notification
 */
export const getReadCount = async (connection, notification_id) => {
  const query = `
    SELECT COUNT(*) AS count
    FROM notification_recipients
    WHERE notification_id = ? AND is_read = 1
  `;

  const conn = connection || db;
  const [rows] = await conn.query(query, [notification_id]);
  return rows[0].count;
};

// ===================================================================
// GET SENT NOTIFICATIONS
// ===================================================================

/**
 * Get sent notifications by sender
 */
export const getSentNotifications = async ({
  sender_id,
  school_id,
  limit,
  offset,
}) => {
  const query = `
    SELECT 
      n.notification_id,
      n.title,
      n.description,
      n.status,
      n.created_at,
      n.updated_at
    FROM notifications n
    WHERE n.sender_id = ?
      AND n.school_id = ?
      AND n.deleted_at IS NULL
    ORDER BY n.created_at DESC
    LIMIT ? OFFSET ?
  `;

  const [rows] = await db.query(query, [sender_id, school_id, limit, offset]);
  return rows;
};

/**
 * Get sent notifications count
 */
export const getSentNotificationsCount = async ({ sender_id, school_id }) => {
  const query = `
    SELECT COUNT(*) AS total
    FROM notifications
    WHERE sender_id = ?
      AND school_id = ?
      AND deleted_at IS NULL
  `;

  const [rows] = await db.query(query, [sender_id, school_id]);
  return rows[0].total;
};

////////////////////////push-notification/////////////////////////////

// Save device token
export async function saveDeviceToken(user_id, device_token, device_type) {
  const query = `
    INSERT INTO device_tokens (user_id, device_token, device_type) 
    VALUES (?, ?, ?)
    ON DUPLICATE KEY UPDATE 
      is_active = 1, 
      updated_at = CURRENT_TIMESTAMP
  `;
  const [result] = await db.query(query, [user_id, device_token, device_type]);
  return result;
}

// // Get user by ID
// export async function getUserById(user_id) {
//   const query = "SELECT * FROM users WHERE user_id = ? AND status = 1";
//   const [rows] = await db.query(query, [user_id]);
//   return rows[0];
// }

// Get student by user ID
export async function getStudentByUserId(user_id) {
  const query = "SELECT * FROM students WHERE user_id = ? AND status = 1";
  const [rows] = await db.query(query, [user_id]);
  return rows[0];
}

// // Create notification
// export async function createNotification(school_id, sender_id, title, description) {
//   const query = 'INSERT INTO notifications (school_id, sender_id, title, description) VALUES (?, ?, ?, ?)';
//   const [result] = await db.query(query, [school_id, sender_id, title, description]);
//   return result.insertId;
// }

// Create notification target
export async function createNotificationTarget(
  school_id,
  notification_id,
  target_type,
  target_user_id,
  class_id,
  section_id,
  role,
) {
  const query = `
    INSERT INTO notification_targets 
    (school_id, notification_id, target_type, target_user_id, class_id, section_id, role) 
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;
  const [result] = await db.query(query, [
    school_id,
    notification_id,
    target_type,
    target_user_id,
    class_id,
    section_id,
    role,
  ]);
  return result;
}

// Create notification recipient
export async function createNotificationRecipient(
  school_id,
  notification_id,
  recipient_id,
) {
  const query =
    "INSERT INTO notification_recipients (school_id, notification_id, recipient_id) VALUES (?, ?, ?)";
  const [result] = await db.query(query, [
    school_id,
    notification_id,
    recipient_id,
  ]);
  return result;
}

// Get users by class and section
export async function getUsersByClassSection(school_id, class_id, section_id) {
  const query = `
    SELECT u.user_id 
    FROM users u
    INNER JOIN students s ON u.user_id = s.user_id
    WHERE u.school_id = ? AND s.class_id = ? AND s.section_id = ? AND u.status = 1 AND s.status = 1
  `;
  const [rows] = await db.query(query, [school_id, class_id, section_id]);
  return rows.map((r) => r.user_id);
}

// Get users by class
export async function getUsersByClass(school_id, class_id) {
  const query = `
    SELECT u.user_id 
    FROM users u
    INNER JOIN students s ON u.user_id = s.user_id
    WHERE u.school_id = ? AND s.class_id = ? AND u.status = 1 AND s.status = 1
  `;
  const [rows] = await db.query(query, [school_id, class_id]);
  return rows.map((r) => r.user_id);
}

// // Get users by role
// export async function getUsersByRole(school_id, role) {
//   const query =
//     "SELECT user_id FROM users WHERE role = ? AND school_id = ? AND status = 1";
//   const [rows] = await db.query(query, [school_id, role]);
//   return rows.map((r) => r.user_id);
// }

// Get all users by school
export async function getUsersBySchool(school_id) {
  const query = "SELECT user_id FROM users WHERE school_id = ? AND status = 1";
  const [rows] = await db.query(query, [school_id]);
  return rows.map((r) => r.user_id);
}

// Get user device tokens
export async function getUserDeviceTokens(user_id) {
  const query =
    "SELECT device_token FROM device_tokens WHERE user_id = ? AND is_active = 1";
  const [rows] = await db.query(query, [user_id]);
  return rows.map((r) => r.device_token);
}

// Deactivate device tokens
export async function deactivateDeviceTokens(tokens) {
  if (tokens.length === 0) return;
  const query =
    "UPDATE device_tokens SET is_active = 0 WHERE device_token IN (?)";
  const [result] = await db.query(query, [tokens]);
  return result;
}

// // Create notification with push
// export async function createNotificationWithPush(
//   school_id,
//   sender_id,
//   title,
//   description,
// ) {
//   const query =
//     "INSERT INTO notifications (school_id, sender_id, title, description) VALUES (?, ?, ?, ?)";
//   const [result] = await db.query(query, [
//     school_id,
//     sender_id,
//     title,
//     description,
//   ]);
//   return result.insertId;
// }

//////////////////////role-permissions////////////////////////////////////////////
// Get all permissions
export async function getAllPermissions() {
  const query = `
        SELECT permission_id, section, \`key\`, description 
        FROM permissions 
        ORDER BY section, permission_id
    `;

  const [rows] = await db.query(query);
  return rows;
}

// Get permissions for a specific role and school
export async function getRolePermissions(role, school_id) {
  console.log(role, school_id);
  const query = `
        SELECT 
            p.permission_id,
            p.section,
            p.\`key\`,
            p.description
        FROM role_permissions rp
        INNER JOIN permissions p ON rp.permission_id = p.permission_id
        WHERE rp.role = ? AND rp.school_id = ?
        ORDER BY p.section, p.permission_id
    `;

  const [rows] = await db.query(query, [role, school_id]);
  return rows;
}

// Validate if permission IDs exist
export async function validatePermissionIds(permissionIds) {
  const placeholders = permissionIds.map(() => "?").join(",");
  const query = `
        SELECT permission_id 
        FROM permissions 
        WHERE permission_id IN (${placeholders})
    `;

  const [rows] = await db.query(query, permissionIds);
  return rows;
}

// Delete ALL permissions for a role and school (used in assign)
export async function deleteAllRolePermissions(role, school_id) {
  const query = `
        DELETE FROM role_permissions 
        WHERE role = ? AND school_id = ?
    `;

  const [result] = await db.query(query, [role, school_id]);
  return result;
}

// Delete SPECIFIC permissions for a role and school (used in remove)
export async function deleteSpecificRolePermissions(
  role,
  permissionIds,
  school_id,
) {
  const placeholders = permissionIds.map(() => "?").join(",");
  const query = `
        DELETE FROM role_permissions 
        WHERE role = ? AND school_id = ? AND permission_id IN (${placeholders})
    `;

  const [result] = await db.query(query, [role, school_id, ...permissionIds]);
  return result;
}

// Insert multiple permissions for a role and school
export async function insertRolePermissions(role, permissionIds, school_id) {
  const values = permissionIds.map((id) => [school_id, role, id]);
  const query = `
        INSERT IGNORE INTO role_permissions (school_id, role, permission_id) 
        VALUES ?
    `;

  const [result] = await db.query(query, [values]);
  return result;
}

// Get users by role
export async function getUsersByRole(role, school_id) {
  let query = "";

  if (role === "teacher") {
    query = `
      SELECT u.user_id, u.name, u.user_email, t.teacher_id
      FROM users u
      JOIN teachers t ON u.user_id = t.user_id
      WHERE u.role = ? AND u.school_id = ? AND u.status = 1
    `;
  } else if (role === "accountant") {
    query = `
      SELECT u.user_id, u.name, u.user_email, a.accountant_id
      FROM users u
      JOIN accountants a ON u.user_id = a.user_id
      WHERE u.role = ? AND u.school_id = ? AND u.status = 1
    `;
  } else if (role === "student") {
    query = `
      SELECT u.user_id, u.name, u.user_email, s.student_id
      FROM users u
      JOIN students s ON u.user_id = s.user_id
      WHERE u.role = ? AND u.school_id = ? AND u.status = 1
    `;
  }

  const [rows] = await db.query(query, [role, school_id]);
  return rows;
}

//Get user by id
export async function getUserById(user_id, school_id) {
  const [rows] = await db.query(
    `SELECT user_id, name, role FROM users WHERE user_id = ? AND school_id = ? AND status = 1`,
    [user_id, school_id],
  );
  return rows[0] || null;
}

// Get user overrides from user_permissions
export async function getUserOverrides(user_id, school_id) {
  const [rows] = await db.query(
    `SELECT permission_id, is_allowed 
     FROM user_permissions 
     WHERE user_id = ? AND school_id = ?`,
    [user_id, school_id],
  );
  return rows;
}

// Delete all user overrides
export async function deleteUserOverrides(user_id, school_id) {
  const [result] = await db.query(
    `DELETE FROM user_permissions WHERE user_id = ? AND school_id = ?`,
    [user_id, school_id],
  );
  return result;
}

// Insert user overrides
export async function insertUserOverrides(user_id, school_id, overrides) {
  const values = overrides.map((o) => [
    user_id,
    school_id,
    o.permission_id,
    o.state === "allowed" ? 1 : 0,
  ]);

  const [result] = await db.query(
    `INSERT INTO user_permissions (user_id, school_id, permission_id, is_allowed) VALUES ?`,
    [values],
  );
  return result;
}

/////////////////////collect fee payment final//////////////
// ============================================
// MODEL - paymentModel.js
// ============================================

/**
 * Calculate fine for an installment based on fine rule
 * @param {Object} installment - Installment object with due_date and amount
 * @param {Object} fineRule - Fine rule object (can be null)
 * @returns {number} Calculated fine amount (0 if no rule or not overdue)
 */
function calculateFine(installment, fineRule) {
  // No fine if no rule exists
  if (!fineRule || !installment.end_due_date) return 0;

  const dueDate = new Date(installment.end_due_date);
  const today = new Date();

  // Set to midnight for accurate day calculation
  dueDate.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);

  // Calculate days overdue
  const daysOverdue = Math.floor((today - dueDate) / (1000 * 60 * 60 * 24));

  // No fine if not overdue or within grace period
  const gracePeriod = parseInt(fineRule.grace_period_days) || 0;
  if (daysOverdue <= gracePeriod) return 0;

  const effectiveDaysOverdue = daysOverdue - gracePeriod;
  const installmentAmount = parseFloat(installment.amount) || 0;
  const fineAmount = parseFloat(fineRule.fine_amount) || 0;
  const maxCap = parseFloat(fineRule.max_fine_cap) || 0;

  let calculatedFine = 0;

  switch (fineRule.fine_type) {
    case "per_day":
      calculatedFine = effectiveDaysOverdue * fineAmount;
      break;

    case "flat_monthly":
      const monthsOverdue = Math.ceil(effectiveDaysOverdue / 30);
      calculatedFine = monthsOverdue * fineAmount;
      break;

    case "percentage":
      calculatedFine = (installmentAmount * fineAmount) / 100;
      break;

    default:
      calculatedFine = 0;
  }

  // Apply max cap if set
  if (maxCap > 0 && calculatedFine > maxCap) {
    calculatedFine = maxCap;
  }

  return parseFloat(calculatedFine.toFixed(2));
}

// schoolAdminModel.js

// Get school info
export async function getSchoolInfo(school_id) {
  const query = `
    SELECT 
      school_id,
      school_name,
      address,
      phone,
      email
    FROM schools
    WHERE school_id = ?
  `;

  const [rows] = await db.query(query, [school_id]);
  return rows[0] || null;
}

// getStudentInfo already exists - use that

export async function verifyStudent(connection, student_id, school_id) {
  const [rows] = await connection.query(
    `SELECT student_id
     FROM students
     WHERE student_id = ?
     AND school_id = ?
     AND deleted_at IS NULL`,
    [student_id, school_id],
  );
  return rows[0] || null;
}

export async function getPendingInstallments(connection, installment_ids) {
  const [rows] = await connection.query(
    `SELECT *
     FROM student_fee_installments
     WHERE id IN (?)
     AND status = 'pending'
     AND deleted_at IS NULL
     ORDER BY installment_no`,
    [installment_ids],
  );
  return rows;
}

export async function getStudentFeeRecord(
  connection,
  student_fee_id,
  student_id,
) {
  const [rows] = await connection.query(
    `SELECT sf.*, f.fee_id, f.fee_head_id, fh.head_name
     FROM student_fees sf
     JOIN fees f ON sf.fee_id = f.fee_id
     JOIN fee_heads fh ON f.fee_head_id = fh.fee_head_id
     WHERE sf.id = ?
     AND sf.student_id = ?
     AND sf.deleted_at IS NULL`,
    [student_fee_id, student_id],
  );
  return rows[0] || null;
}

export async function getActiveFineRule(connection, school_id, fee_head_id) {
  // Priority: specific fee_head rule > all_fees rule
  const [specificRows] = await connection.query(
    `SELECT *
     FROM fine_rules
     WHERE school_id = ?
     AND fee_head_id = ?
     AND applicable_to = 'specific_fee_head'
     AND status = 1
     AND deleted_at IS NULL
     ORDER BY created_at DESC
     LIMIT 1`,
    [school_id, fee_head_id],
  );

  if (specificRows.length > 0) return specificRows[0];

  // Fallback to general rule
  const [generalRows] = await connection.query(
    `SELECT *
     FROM fine_rules
     WHERE school_id = ?
     AND applicable_to = 'all_fees'
     AND status = 1
     AND deleted_at IS NULL
     ORDER BY created_at DESC
     LIMIT 1`,
    [school_id],
  );

  return generalRows[0] || null;
}

//old without receipt
export async function insertPayments(
  connection,
  installments,
  {
    school_id,
    student_id,
    feeRecord,
    fineRule,
    payment_mode,
    transaction_ref,
    payment_gateway,
    remarks,
  },
) {
  await connection.query(
    `INSERT INTO payments (
      school_id,
      student_id,
      fee_id,
      student_fee_installment_id,
      amount,
      fine_amount,
      payment_mode,
      status,
      transaction_ref,
      payment_gateway,
      remarks,
      paid_on
    ) VALUES ?`,
    [
      installments.map((inst) => [
        school_id,
        student_id,
        feeRecord.fee_id,
        inst.id,
        parseFloat(inst.amount),
        calculateFine(inst, fineRule),
        payment_mode,
        "success",
        transaction_ref || null,
        payment_gateway || null,
        remarks || null,
        new Date(),
      ]),
    ],
  );
}

// //new with receipt
// export async function insertPayments(
//   connection,
//   installments,
//   {
//     school_id,
//     student_id,
//     feeRecord,
//     fineRule,
//     payment_mode,
//     transaction_ref,
//     payment_gateway,
//     remarks,
//   },
// ) {
//   const [result] = await connection.query(  // ✅ Destructure result
//     `INSERT INTO payments (
//       school_id,
//       student_id,
//       fee_id,
//       student_fee_installment_id,
//       amount,
//       fine_amount,
//       payment_mode,
//       status,
//       transaction_ref,
//       payment_gateway,
//       remarks,
//       paid_on
//     ) VALUES ?`,
//     [
//       installments.map((inst) => [
//         school_id,
//         student_id,
//         feeRecord.fee_id,
//         inst.id,
//         parseFloat(inst.amount),
//         calculateFine(inst, fineRule),
//         payment_mode,
//         "success",
//         transaction_ref || null,
//         payment_gateway || null,
//         remarks || null,
//         new Date(),
//       ]),
//     ],
//   );

//   return result;  // ✅ Return result
// }

export async function markInstallmentsPaid(connection, installment_ids) {
  await connection.query(
    `UPDATE student_fee_installments
     SET status = 'paid',
         paid_on = NOW(),
         updated_at = NOW()
     WHERE id IN (?)`,
    [installment_ids],
  );
}

export async function updateStudentFeeSummary(
  connection,
  student_fee_id,
  newPaidAmount,
  newStatus,
) {
  await connection.query(
    `UPDATE student_fees
     SET paid_amount = ?,
         status = ?,
         updated_at = NOW()
     WHERE id = ?`,
    [newPaidAmount, newStatus, student_fee_id],
  );
}

//////////////////////new functions in collect fee payment for transport fee///////////
export async function getPendingTransportInstallments(
  connection,
  transport_installment_ids,
) {
  const [rows] = await connection.query(
    `SELECT *
     FROM student_transport_installments
     WHERE student_transport_installment_id IN (?)
     AND status = 'pending'
     AND deleted_at IS NULL
     ORDER BY installment_no`,
    [transport_installment_ids],
  );
  return rows;
}

export async function getStudentTransportFeeRecord(
  connection,
  student_transport_fee_id,
  student_id,
) {
  const [rows] = await connection.query(
    `SELECT 
      stf.*,
      tf.transport_fee_id,
      tf.fee_head_id,
      fh.head_name,
      tr.route_name,
      trs.stop_name
     FROM student_transport_fees stf
     JOIN transport_fees tf ON stf.transport_fee_id = tf.transport_fee_id
     JOIN fee_heads fh ON tf.fee_head_id = fh.fee_head_id
     JOIN student_transport st ON stf.student_transport_id = st.student_transport_id
     JOIN transport_routes tr ON st.transport_route_id = tr.transport_route_id
     JOIN transport_route_stops trs ON st.transport_route_stop_id = trs.transport_route_stop_id
     WHERE stf.student_transport_fee_id = ?
     AND stf.student_id = ?
     AND stf.deleted_at IS NULL`,
    [student_transport_fee_id, student_id],
  );
  return rows[0] || null;
}

export async function insertTransportPayment(
  connection,
  transportInstallments,
  {
    school_id,
    student_id,
    transportFeeRecord,
    payment_mode,
    transaction_ref,
    payment_gateway,
    remarks,
  },
) {
  const [result] = await connection.query(
    `INSERT INTO payments (
      school_id,
      student_id,
      fee_id,
      transport_fee_id,
      student_transport_installment_id,
      amount,
      fine_amount,
      payment_mode,
      status,
      transaction_ref,
      payment_gateway,
      remarks,
      paid_on
    ) VALUES ?`,
    [
      transportInstallments.map((inst) => [
        school_id,
        student_id,
        null, // ← fee_id NULL
        transportFeeRecord.transport_fee_id, // ← transport_fee_id filled
        inst.student_transport_installment_id,
        parseFloat(inst.amount),
        0,
        payment_mode,
        "success",
        transaction_ref || null,
        payment_gateway || null,
        remarks || null,
        new Date(),
      ]),
    ],
  );
  return result;
}

export async function markTransportInstallmentsPaid(
  connection,
  transport_installment_ids,
) {
  await connection.query(
    `UPDATE student_transport_installments
     SET status = 'paid',
         paid_on = NOW(),
         updated_at = NOW()
     WHERE student_transport_installment_id IN (?)`,
    [transport_installment_ids],
  );
}

export async function updateStudentTransportFeeSummary(
  connection,
  student_transport_fee_id,
  newPaidAmount,
  newStatus,
) {
  await connection.query(
    `UPDATE student_transport_fees
     SET paid_amount = ?,
         status = ?,
         updated_at = NOW()
     WHERE student_transport_fee_id = ?`,
    [newPaidAmount, newStatus, student_transport_fee_id],
  );
}

///////////////////////////homework///////////////////////////////////////
export async function insertHomework(data, connection) {
  const [result] = await connection.query(
    `INSERT INTO homeworks
     (school_id, teacher_id, class_id, section_id, subject_id,
      title, description, due_date, attachment, created_by, created_by_role)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.school_id,
      data.teacher_id,
      data.class_id,
      data.section_id,
      data.subject_id,
      data.title, // null
      data.description,
      data.due_date,
      data.attachment, // single PDF path ya null
      data.created_by,
      data.created_by_role,
    ],
  );
  return result.insertId;
}

export async function getHomeworks(school_id, role, teacher_id) {
  let whereClause = "h.school_id = ? AND h.deleted_at IS NULL AND h.status = 1";
  let values = [school_id];

  // Teacher sirf apna homework dekhe
  if (role === "teacher") {
    whereClause += " AND h.teacher_id = ?";
    values.push(teacher_id);
  }

  const [rows] = await db.query(
    `SELECT
        h.homework_id,
        h.teacher_id,
        h.description,
        DATE_FORMAT(h.due_date, '%Y-%m-%d') as due_date,
        h.attachment,
        DATE_FORMAT(h.created_at, '%Y-%m-%d') as created_at,
        h.created_by_role,
        c.class_name,
        s.section_name,
        sub.subject_name,

        COUNT(hs.student_id)                                    AS total_students,
        COALESCE(SUM(hs.status = 'submitted'), 0)               AS submitted_count,
        COALESCE(SUM(hs.status = 'assigned'), 0)                AS pending_count,
        COALESCE(SUM(hs.status = 'late'), 0)                    AS late_count

     FROM homeworks h
     JOIN classes   c   ON c.class_id    = h.class_id
     JOIN sections  s   ON s.section_id  = h.section_id
     JOIN subjects  sub ON sub.subject_id = h.subject_id
     LEFT JOIN homework_students hs
            ON hs.homework_id = h.homework_id
            AND hs.is_active  = 1
            AND hs.deleted_at IS NULL

     WHERE ${whereClause}

     GROUP BY h.homework_id
     ORDER BY h.created_at DESC`,
    values,
  );

  return rows;
}

export async function getHomeworkDetail(homework_id, school_id) {
  const [rows] = await db.query(
    `SELECT
        h.homework_id,
        h.teacher_id,
        h.description,
        h.due_date,
        h.attachment,
        h.created_at,
        h.created_by_role,
        c.class_name,
        s.section_name,
        sub.subject_name

     FROM homeworks h
     JOIN classes   c   ON c.class_id    = h.class_id
     JOIN sections  s   ON s.section_id  = h.section_id
     JOIN subjects  sub ON sub.subject_id = h.subject_id

     WHERE h.homework_id = ?
       AND h.school_id   = ?
       AND h.deleted_at  IS NULL
       AND h.status      = 1`,
    [homework_id, school_id],
  );
  return rows[0] || null;
}

export async function getHomeworkStudentSubmissions(homework_id) {
  const [rows] = await db.query(
    `SELECT
        hs.student_id,
        u.name          AS student_name,
        st.roll_no,
        hs.status,
        hs.submitted_at,
        hs.submission_file

     FROM homework_students hs
     JOIN students st ON st.student_id = hs.student_id
     JOIN users    u  ON u.user_id     = st.user_id

     WHERE hs.homework_id  = ?
       AND hs.is_active    = 1
       AND hs.deleted_at   IS NULL

     ORDER BY
        FIELD(hs.status, 'submitted', 'checked', 'late', 'assigned'),
        u.name ASC`,
    [homework_id],
  );
  return rows;
}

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

export async function getStudentsByClassSections(
  class_id,
  section_id,
  school_id,
  connection,
) {
  const [rows] = await connection.query(
    `SELECT student_id
     FROM students
     WHERE class_id  = ?
       AND section_id = ?
       AND school_id  = ?
       AND status     = 1
       AND deleted_at IS NULL`,
    [class_id, section_id, school_id],
  );
  return rows;
}

export async function insertHomeworkStudents(values, connection) {
  if (!values.length) return;

  const placeholders = values.map(() => "(?, ?)").join(",");
  const flatValues = values.flat();

  await connection.query(
    `INSERT INTO homework_students (homework_id, student_id)
     VALUES ${placeholders}`,
    flatValues,
  );
}

////////////////////////////Co-scholastic api with marksheet generation api//////////////////////////////////////

export async function createCoScholasticGrade(data) {
  const [result] = await db.query(
    `INSERT INTO co_scholastic_grades
     (school_id, student_id, subject_id, term, grade, academic_year)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      data.school_id,
      data.student_id,
      data.subject_id,
      data.term,
      data.grade,
      data.academic_year,
    ],
  );

  return { co_scholastic_grades_id: result.insertId };
}

export async function getCoScholasticGrades({
  school_id,
  student_id,
  academic_year,
  term,
  subject_id,
}) {
  let sql = `
    SELECT 
      csg.*,
      s.subject_name,
      u.name as student_name,
      st.roll_no
    FROM co_scholastic_grades csg
    JOIN subjects s ON s.subject_id = csg.subject_id
    JOIN students st ON st.student_id = csg.student_id
    JOIN users u ON u.user_id = st.user_id
    WHERE csg.school_id = ? AND csg.deleted_at IS NULL
  `;
  const params = [school_id];

  if (student_id) {
    sql += " AND csg.student_id = ?";
    params.push(student_id);
  }

  if (academic_year) {
    sql += " AND csg.academic_year = ?";
    params.push(academic_year);
  }

  if (term) {
    sql += " AND csg.term = ?";
    params.push(term);
  }

  if (subject_id) {
    sql += " AND csg.subject_id = ?";
    params.push(subject_id);
  }

  sql += " ORDER BY csg.term, s.subject_name";

  return (await db.query(sql, params))[0];
}

export async function updateCoScholasticGrade({
  school_id,
  co_scholastic_grades_id,
  updateData,
}) {
  const fields = [];
  const values = [];

  for (const key in updateData) {
    fields.push(`${key} = ?`);
    values.push(updateData[key]);
  }

  values.push(school_id, co_scholastic_grades_id);

  const [result] = await db.query(
    `UPDATE co_scholastic_grades 
     SET ${fields.join(", ")}
     WHERE school_id = ? AND co_scholastic_grades_id = ? AND deleted_at IS NULL`,
    values,
  );

  if (result.affectedRows === 0) {
    throw new Error("Grade not found");
  }

  return true;
}

export async function deleteCoScholasticGrade({
  school_id,
  co_scholastic_grades_id,
}) {
  const [result] = await db.query(
    `UPDATE co_scholastic_grades
     SET deleted_at = CURRENT_TIMESTAMP
     WHERE school_id = ? AND co_scholastic_grades_id = ? AND deleted_at IS NULL`,
    [school_id, co_scholastic_grades_id],
  );

  if (result.affectedRows === 0) {
    throw new Error("Grade not found or already deleted");
  }

  return true;
}

export async function checkCoScholasticGradeExists({
  student_id,
  subject_id,
  term,
  academic_year,
}) {
  const [rows] = await db.query(
    `SELECT 1 FROM co_scholastic_grades
     WHERE student_id = ? AND subject_id = ? AND term = ? AND academic_year = ? AND deleted_at IS NULL
     LIMIT 1`,
    [student_id, subject_id, term, academic_year],
  );
  return rows.length > 0;
}

export async function getSubjectById(subject_id) {
  const [rows] = await db.query(
    `SELECT * FROM subjects WHERE subject_id = ? AND status = 1`,
    [subject_id],
  );
  return rows[0] || null;
}

// ===============================================
// MARKSHEET GENERATION HELPERS
// ===============================================

// export async function getStudentInfo(student_id, school_id) {
//   const [rows] = await db.query(
//     `SELECT
//       s.student_id,
//       s.admission_no,
//       s.roll_no,
//       s.father_name,
//       s.mother_name,
//       s.dob,
//       s.address,
//       u.name,
//       c.class_name,
//       sec.section_name,
//       s.class_id,
//       s.section_id
//     FROM students s
//     JOIN users u ON u.user_id = s.user_id
//     JOIN classes c ON c.class_id = s.class_id
//     JOIN sections sec ON sec.section_id = s.section_id
//     WHERE s.student_id = ? AND s.school_id = ? AND s.status = 1
//     LIMIT 1`,
//     [student_id, school_id]
//   );
//   return rows[0] || null;
// }
//new model for new marksheet code
export async function getGradeRules(school_id) {
  const [rows] = await db.query(
    `
    SELECT min_percentage, max_percentage, grade, grade_point
    FROM school_grade_rules
    WHERE school_id = ?
    AND deleted_at IS NULL
    ORDER BY min_percentage DESC
  `,
    [school_id],
  );

  return rows;
}

export async function getScholasticMarks({
  school_id,
  student_id,
  class_id,
  section_id,
  academic_year,
}) {
  const [rows] = await db.query(
    `SELECT 
      e.exam_id,  
      em.marks_obtained,
      em.is_absent,
      s.subject_id,
      s.subject_name,
      e.exam_name,
      e.term,
      e.weightage_percentage,
      et.max_marks,
      et.min_passing_marks 
    FROM exam_marks em
    JOIN exam_timetable et ON et.timetable_id = em.timetable_id
    JOIN exams e ON e.exam_id = et.exam_id
    JOIN subjects s ON s.subject_id = et.subject_id
    WHERE em.school_id = ? 
      AND em.student_id = ? 
      AND et.class_id = ?
      AND et.section_id = ?
      AND e.academic_year = ?
      AND s.assessment_model = 'scholastic'
      AND em.deleted_at IS NULL
      AND et.deleted_at IS NULL
      AND e.deleted_at IS NULL
    ORDER BY s.subject_name, e.term, e.exam_name`,
    [school_id, student_id, class_id, section_id, academic_year],
  );
  return rows;
}

export async function getStudentAttendance({
  school_id,
  student_id,
  academic_year,
}) {
  const [rows] = await db.query(
    `SELECT 
      COUNT(*) as total_working_days,
      SUM(CASE WHEN status = 'P' THEN 1 ELSE 0 END) as total_attendance
    FROM student_attendance
    WHERE school_id = ? 
      AND student_id = ? 
      AND YEAR(attendance_date) = ?`,
    [school_id, student_id, academic_year.split("-")[0]],
  );
  return rows[0] || { total_working_days: 0, total_attendance: 0 };
}

///////////////////////////////admin card//////////////////////////////////////////
// export async function getSchoolInfo(school_id) {
//   const [rows] = await db.query(
//     `SELECT school_name, address, phone, email
//      FROM schools
//      WHERE school_id = ? AND status = 1`,
//     [school_id]
//   );
//   return rows[0] || null;
// }

export async function getExamById(exam_id) {
  const [rows] = await db.query(
    `SELECT exam_id, exam_name, academic_year, start_date, end_date
     FROM exams 
     WHERE exam_id = ? AND deleted_at IS NULL`,
    [exam_id],
  );
  return rows[0] || null;
}

export async function getClassById(class_id) {
  const [rows] = await db.query(
    `SELECT class_id, class_name 
     FROM classes 
     WHERE class_id = ?`,
    [class_id],
  );
  return rows[0] || null;
}

export async function getSectionById(section_id) {
  const [rows] = await db.query(
    `SELECT section_id, section_name 
     FROM sections 
     WHERE section_id = ?`,
    [section_id],
  );
  return rows[0] || null;
}

export async function getExamTimetableForAdmitCard({
  exam_id,
  class_id,
  section_id,
}) {
  const [rows] = await db.query(
    `SELECT 
      et.timetable_id,
      et.exam_date,
      et.start_time,
      et.end_time,
      et.room_no,
      s.subject_name
    FROM exam_timetable et
    JOIN subjects s ON s.subject_id = et.subject_id
    WHERE et.exam_id = ? 
      AND et.class_id = ? 
      AND et.section_id = ?
      AND et.deleted_at IS NULL
    ORDER BY et.exam_date ASC, et.start_time ASC`,
    [exam_id, class_id, section_id],
  );
  return rows;
}

export async function getStudentForAdmitCard({
  school_id,
  class_id,
  section_id,
  student_id,
}) {
  const [rows] = await db.query(
    `SELECT 
      s.student_id,
      s.roll_no,
      s.admission_no,
      s.dob,
      s.father_name,
      s.mother_name,
      s.address,
      s.student_photo,
      u.name
    FROM students s
    JOIN users u ON u.user_id = s.user_id
    WHERE s.school_id = ? 
      AND s.class_id = ? 
      AND s.section_id = ?
      AND s.student_id = ?
      AND s.status = 1
      AND s.deleted_at IS NULL`,
    [school_id, class_id, section_id, student_id],
  );
  return rows;
}

export async function getStudentsForAdmitCard({
  school_id,
  class_id,
  section_id,
}) {
  const [rows] = await db.query(
    `SELECT 
      s.student_id,
      s.roll_no,
      s.admission_no,
      s.dob,
      s.father_name,
      s.mother_name,
      s.address,
      s.student_photo,
      u.name
    FROM students s
    JOIN users u ON u.user_id = s.user_id
    WHERE s.school_id = ? 
      AND s.class_id = ? 
      AND s.section_id = ?
      AND s.status = 1
      AND s.deleted_at IS NULL
    ORDER BY s.roll_no ASC`,
    [school_id, class_id, section_id],
  );
  return rows;
}

//////////////////////////////////////Transport fee/////////////////////////////////////

// ============================================================
// ROUTE QUERIES
// ============================================================

export async function createRoute(school_id, routeData) {
  const { route_name, vehicle_no, driver_name, driver_phone } = routeData;
  const [result] = await db.query(
    `INSERT INTO transport_routes 
      (school_id, route_name, vehicle_no, driver_name, driver_phone) 
     VALUES (?, ?, ?, ?, ?)`,
    [
      school_id,
      route_name,
      vehicle_no || null,
      driver_name || null,
      driver_phone || null,
    ],
  );
  return result.insertId;
}

export async function updateRoute(school_id, routeData) {
  const {
    transport_route_id,
    route_name,
    vehicle_no,
    driver_name,
    driver_phone,
    status,
  } = routeData;
  const [result] = await db.query(
    `UPDATE transport_routes 
     SET route_name = ?, vehicle_no = ?, driver_name = ?, driver_phone = ?, status = ?
     WHERE transport_route_id = ? AND school_id = ? AND deleted_at IS NULL`,
    [
      route_name,
      vehicle_no || null,
      driver_name || null,
      driver_phone || null,
      status,
      transport_route_id,
      school_id,
    ],
  );
  return result.affectedRows;
}

export async function deleteRoute(school_id, transport_route_id) {
  const [result] = await db.query(
    `UPDATE transport_routes 
     SET deleted_at = CURRENT_TIMESTAMP, status = 0
     WHERE transport_route_id = ? AND school_id = ? AND deleted_at IS NULL`,
    [transport_route_id, school_id],
  );
  return result.affectedRows;
}

export async function getRoutes(school_id) {
  const [rows] = await db.query(
    `SELECT 
      tr.transport_route_id,
      tr.route_name,
      tr.vehicle_no,
      tr.driver_name,
      tr.driver_phone,
      tr.status,
      tr.created_at,
      COUNT(trs.transport_route_stop_id) AS total_stops
     FROM transport_routes tr
     LEFT JOIN transport_route_stops trs 
       ON tr.transport_route_id = trs.transport_route_id 
       AND trs.deleted_at IS NULL
     WHERE tr.school_id = ? AND tr.deleted_at IS NULL
     GROUP BY tr.transport_route_id
     ORDER BY tr.route_name ASC`,
    [school_id],
  );
  return rows;
}

export async function getRouteById(school_id, transport_route_id) {
  const [rows] = await db.query(
    `SELECT * FROM transport_routes
     WHERE transport_route_id = ? AND school_id = ? AND deleted_at IS NULL`,
    [transport_route_id, school_id],
  );
  return rows[0] || null;
}

// ============================================================
// STOP QUERIES
// ============================================================

export async function createStop(school_id, stopData) {
  const {
    transport_route_id,
    stop_name,
    distance_km,
    base_amount,
    fee_frequency,
    fee_head_id,
  } = stopData;
  const [result] = await db.query(
    `INSERT INTO transport_route_stops 
      (transport_route_id, school_id, stop_name, distance_km, base_amount, fee_frequency, fee_head_id) 
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      transport_route_id,
      school_id,
      stop_name,
      distance_km || null,
      base_amount,
      fee_frequency,
      fee_head_id,
    ],
  );
  return result.insertId;
}

//removed hee_head_id
export async function updateStop(school_id, stopData) {
  const {
    transport_route_stop_id,
    stop_name,
    distance_km,
    base_amount,
    fee_frequency,
    status,
  } = stopData;
  const [result] = await db.query(
    `UPDATE transport_route_stops 
     SET stop_name = ?, distance_km = ?, base_amount = ?, fee_frequency = ?, status = ?
     WHERE transport_route_stop_id = ? AND school_id = ? AND deleted_at IS NULL`,
    [
      stop_name,
      distance_km || null,
      base_amount,
      fee_frequency,
      status,
      transport_route_stop_id,
      school_id,
    ],
  );
  return result.affectedRows;
}

export async function deleteStop(school_id, transport_route_stop_id) {
  const [result] = await db.query(
    `UPDATE transport_route_stops 
     SET deleted_at = CURRENT_TIMESTAMP, status = 0
     WHERE transport_route_stop_id = ? AND school_id = ? AND deleted_at IS NULL`,
    [transport_route_stop_id, school_id],
  );
  return result.affectedRows;
}

export async function getStops(school_id, transport_route_id) {
  const [rows] = await db.query(
    `SELECT 
      trs.transport_route_stop_id,
      trs.transport_route_id,
      trs.stop_name,
      trs.distance_km,
      trs.base_amount,
      trs.fee_frequency,
      trs.status,
      trs.created_at,
      COUNT(st.student_transport_id) AS total_students
     FROM transport_route_stops trs
     LEFT JOIN student_transport st 
       ON trs.transport_route_stop_id = st.transport_route_stop_id 
       AND st.is_active = 1
       AND st.deleted_at IS NULL
     WHERE trs.school_id = ? AND trs.transport_route_id = ? AND trs.deleted_at IS NULL
     GROUP BY trs.transport_route_stop_id
     ORDER BY trs.stop_name ASC`,
    [school_id, transport_route_id],
  );
  return rows;
}

export async function getStopById(school_id, transport_route_stop_id) {
  const [rows] = await db.query(
    `SELECT * FROM transport_route_stops
     WHERE transport_route_stop_id = ? AND school_id = ? AND deleted_at IS NULL`,
    [transport_route_stop_id, school_id],
  );
  return rows[0] || null;
}

// ============================================================
// TRANSPORT FEE QUERIES
// ============================================================

export async function getTransportFeeByStop(
  school_id,
  transport_route_stop_id,
  academic_year,
  connection = null,
) {
  const conn = connection || db;
  const [rows] = await conn.query(
    `SELECT * FROM transport_fees
     WHERE school_id = ? 
       AND transport_route_stop_id = ? 
       AND academic_year = ?
       AND deleted_at IS NULL`,
    [school_id, transport_route_stop_id, academic_year],
  );
  return rows[0] || null;
}

export async function createTransportFee(
  school_id,
  feeData,
  connection = null,
) {
  const conn = connection || db;
  const {
    transport_route_stop_id,
    fee_head_id,
    academic_year,
    base_amount,
    fee_frequency,
  } = feeData;

  await conn.query(
    `INSERT INTO transport_fees 
      (school_id, transport_route_stop_id, fee_head_id, academic_year, base_amount, fee_frequency) 
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE status = status`,
    [
      school_id,
      transport_route_stop_id,
      fee_head_id,
      academic_year,
      base_amount,
      fee_frequency,
    ],
  );

  // Ab jo bhi row hai — existing ya nai — fetch karo
  const [rows] = await conn.query(
    `SELECT * FROM transport_fees
     WHERE school_id = ? 
       AND transport_route_stop_id = ? 
       AND academic_year = ?
       AND deleted_at IS NULL`,
    [school_id, transport_route_stop_id, academic_year],
  );
  return rows[0];
}

export async function getTransportFeeById(
  school_id,
  transport_fee_id,
  connection = null,
) {
  const conn = connection || db;
  const [rows] = await conn.query(
    `SELECT * FROM transport_fees
     WHERE transport_fee_id = ? AND school_id = ? AND deleted_at IS NULL`,
    [transport_fee_id, school_id],
  );
  return rows[0] || null;
}

// ============================================================
// STUDENT TRANSPORT QUERIES
// ============================================================

export async function getActiveStudentTransport(student_id, academic_year) {
  const [rows] = await db.query(
    `SELECT * FROM student_transport
     WHERE student_id = ? AND academic_year = ? AND is_active = 1 AND deleted_at IS NULL`,
    [student_id, academic_year],
  );
  return rows[0] || null;
}

export async function createStudentTransport(transportData, connection = null) {
  const conn = connection || db;
  const {
    student_id,
    school_id,
    transport_route_id,
    transport_route_stop_id,
    academic_year,
    academic_year_end,
    assigned_on,
  } = transportData;
  const [result] = await conn.query(
    `INSERT INTO student_transport 
      (student_id, school_id, transport_route_id, transport_route_stop_id, 
       academic_year, academic_year_end, assigned_on) 
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      student_id,
      school_id,
      transport_route_id,
      transport_route_stop_id,
      academic_year,
      academic_year_end,
      assigned_on,
    ],
  );
  return result.insertId;
}

export async function createStudentTransportFee(feeData, connection = null) {
  const conn = connection || db;
  const {
    student_transport_id,
    student_id,
    school_id,
    transport_fee_id,
    academic_year,
    assigned_amount,
  } = feeData;
  const [result] = await conn.query(
    `INSERT INTO student_transport_fees 
      (student_transport_id, student_id, school_id, transport_fee_id, academic_year, assigned_amount) 
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      student_transport_id,
      student_id,
      school_id,
      transport_fee_id,
      academic_year,
      assigned_amount,
    ],
  );
  return result.insertId;
}

export async function createTransportInstallments(
  installments,
  connection = null,
) {
  const conn = connection || db;
  const values = installments.map((i) => [
    i.student_transport_fee_id,
    i.school_id,
    i.installment_no,
    i.amount,
    i.due_date,
    i.start_due_date,
    i.end_due_date,
  ]);
  const [result] = await conn.query(
    `INSERT INTO student_transport_installments 
      (student_transport_fee_id, school_id, installment_no, amount, due_date, start_due_date, end_due_date) 
     VALUES ?`,
    [values],
  );
  return result.affectedRows;
}

export async function discontinueStudentTransport(
  school_id,
  student_id,
  academic_year,
  discontinued_on,
  discontinue_reason,
) {
  const [result] = await db.query(
    `UPDATE student_transport 
     SET is_active = 0, discontinued_on = ?, discontinue_reason = ?
     WHERE student_id = ? AND school_id = ? AND academic_year = ? AND is_active = 1 AND deleted_at IS NULL`,
    [
      discontinued_on,
      discontinue_reason || null,
      student_id,
      school_id,
      academic_year,
    ],
  );
  return result.affectedRows;
}

export async function discontinueStudentTransportFee(
  school_id,
  student_id,
  academic_year,
  discontinued_on,
  discontinue_reason,
) {
  const [result] = await db.query(
    `UPDATE student_transport_fees 
     SET discontinued_on = ?, discontinue_reason = ?
     WHERE student_id = ? AND school_id = ? AND academic_year = ? AND deleted_at IS NULL`,
    [
      discontinued_on,
      discontinue_reason || null,
      student_id,
      school_id,
      academic_year,
    ],
  );
  return result.affectedRows;
}

export async function getStudentTransportDetails(
  school_id,
  student_id,
  academic_year,
) {
  const [rows] = await db.query(
    `SELECT 
      st.student_transport_id,
      st.student_id,
      st.academic_year,
      st.assigned_on,
      st.is_active,
      st.discontinued_on,
      st.discontinue_reason,
      tr.transport_route_id,
      tr.route_name,
      tr.vehicle_no,
      tr.driver_name,
      tr.driver_phone,
      trs.transport_route_stop_id,
      trs.stop_name,
      trs.distance_km,
      trs.base_amount,
      trs.fee_frequency,
      stf.student_transport_fee_id,
      stf.assigned_amount,
      stf.paid_amount,
      stf.pending_amount,
      stf.status AS fee_status
     FROM student_transport st
     JOIN transport_routes tr ON st.transport_route_id = tr.transport_route_id
     JOIN transport_route_stops trs ON st.transport_route_stop_id = trs.transport_route_stop_id
     LEFT JOIN student_transport_fees stf 
       ON st.student_transport_id = stf.student_transport_id
       AND stf.deleted_at IS NULL
     WHERE st.school_id = ? AND st.student_id = ? AND st.academic_year = ? AND st.deleted_at IS NULL`,
    [school_id, student_id, academic_year],
  );
  return rows[0] || null;
}

export async function getRouteStudents(
  school_id,
  transport_route_id,
  academic_year,
) {
  const [rows] = await db.query(
    `SELECT 
      st.student_transport_id,
      st.student_id,
      st.academic_year,
      st.assigned_on,
      st.is_active,
      u.name AS student_name,
      s.admission_no,
      s.roll_no,
      c.class_name,
      sec.section_name,
      trs.stop_name,
      trs.base_amount,
      trs.fee_frequency,
      stf.assigned_amount,
      stf.paid_amount,
      stf.pending_amount,
      stf.status AS fee_status
     FROM student_transport st
     JOIN students s ON st.student_id = s.student_id
     JOIN users u ON s.user_id = u.user_id
     JOIN classes c ON s.class_id = c.class_id
     JOIN sections sec ON s.section_id = sec.section_id
     JOIN transport_route_stops trs ON st.transport_route_stop_id = trs.transport_route_stop_id
     LEFT JOIN student_transport_fees stf 
       ON st.student_transport_id = stf.student_transport_id
       AND stf.deleted_at IS NULL
     WHERE st.school_id = ? AND st.transport_route_id = ? AND st.academic_year = ? AND st.deleted_at IS NULL
     ORDER BY trs.stop_name ASC, u.name ASC`,
    [school_id, transport_route_id, academic_year],
  );
  return rows;
}

export async function getTransportFeeHeadId(school_id) {
  const [rows] = await db.query(
    `SELECT fee_head_id FROM fee_heads
     WHERE school_id = ? AND head_name = 'Transport Fee' AND deleted_at IS NULL
     LIMIT 1`,
    [school_id],
  );
  return rows[0]?.fee_head_id || null;
}

// Total active students of school
export async function getTotalStudents(school_id) {
  const [rows] = await db.query(
    `SELECT COUNT(*) AS total 
     FROM students 
     WHERE school_id = ? AND status = 1 AND deleted_at IS NULL`,
    [school_id],
  );
  return rows[0].total;
}

// Total active teachers of school
export async function getTotalTeachers(school_id) {
  const [rows] = await db.query(
    `SELECT COUNT(*) AS total 
     FROM teachers 
     WHERE school_id = ? AND status = 1`,
    [school_id],
  );
  return rows[0].total;
}

// Total active accountants of school
export async function getTotalAccountants(school_id) {
  const [rows] = await db.query(
    `SELECT COUNT(*) AS total 
     FROM accountants 
     WHERE school_id = ? AND status = 1`,
    [school_id],
  );
  return rows[0].total;
}

// Total active classes of school
export async function getTotalClasses(school_id) {
  const [rows] = await db.query(
    `SELECT COUNT(*) AS total 
     FROM classes 
     WHERE school_id = ? AND status = 1`,
    [school_id],
  );
  return rows[0].total;
}

// Total active sections of school
export async function getTotalSections(school_id) {
  const [rows] = await db.query(
    `SELECT COUNT(*) AS total 
     FROM sections 
     WHERE school_id = ? AND status = 1`,
    [school_id],
  );
  return rows[0].total;
}

// Aaj ke student attendance ka breakdown (P/A/L/H/OL)
export async function getTodayStudentAttendance(school_id) {
  const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD

  const [rows] = await db.query(
    `SELECT 
       status,
       COUNT(*) AS count
     FROM student_attendance
     WHERE school_id = ? AND attendance_date = ?
     GROUP BY status`,
    [school_id, today],
  );

  // Default structure — agar aaj koi attendance mark na hui ho
  const result = { P: 0, A: 0, L: 0, H: 0, OL: 0, total_marked: 0 };

  rows.forEach((row) => {
    result[row.status] = row.count;
    result.total_marked += row.count;
  });

  return result;
}

export async function getTodayTeacherAttendance(school_id) {
  const today = new Date().toISOString().split("T")[0];

  const [rows] = await db.query(
    `SELECT 
       status,
       COUNT(*) AS count
     FROM teacher_attendance
     WHERE school_id = ? AND attendance_date = ?
     GROUP BY status`,
    [school_id, today],
  );

  const result = { P: 0, A: 0, L: 0, H: 0, OL: 0, total_marked: 0 };

  rows.forEach((row) => {
    result[row.status] = row.count;
    result.total_marked += row.count;
  });

  return result;
}

export async function getTodayAccountantAttendance(school_id) {
  const today = new Date().toISOString().split("T")[0];

  const [rows] = await db.query(
    `SELECT 
       status,
       COUNT(*) AS count
     FROM accountant_attendance
     WHERE school_id = ? AND attendance_date = ?
     GROUP BY status`,
    [school_id, today],
  );

  const result = { P: 0, A: 0, L: 0, H: 0, OL: 0, total_marked: 0 };

  rows.forEach((row) => {
    result[row.status] = row.count;
    result.total_marked += row.count;
  });

  return result;
}

//to Get all academic years of a school
export async function getAcademicYearsBySchool(school_id) {
  const [rows] = await db.query(
    `SELECT academic_year_id, year_name, start_date, end_date, is_current, status, created_at
     FROM academic_years
     WHERE school_id = ? AND deleted_at IS NULL
     ORDER BY start_date DESC`,
    [school_id]
  );
  return rows;
}