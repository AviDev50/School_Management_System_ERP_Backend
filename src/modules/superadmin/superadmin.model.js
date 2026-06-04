import db from "../../config/db.js";

export async function createSchool(
  conn,
  school_name,
  school_code,
  email,
  phone,
  address,
) {
  const [result] = await conn.query(
    "INSERT INTO schools (school_name,school_code,email,phone,address) VALUES (?, ?, ?, ?, ?)",
    [school_name, school_code, email, phone, address],
  );
  return result.insertId;
}

export async function getUserByEmail(conn, user_email) {
  const [rows] = await conn.query(
    "SELECT user_id FROM users WHERE user_email = ?",
    [user_email],
  );
  return rows[0];
}

export async function createUser(conn, data) {
  const { schoolId, name, user_email, password, role } = data;

  const [result] = await conn.query(
    `INSERT INTO users (name, user_email, password,role,school_id)
     VALUES (?, ?, ?, ?, ?)`,
    [name, user_email, password, role, schoolId],
  );

  return result.insertId;
}

export async function createSchoolAdmin(conn, userId, schoolId) {
  await conn.query(
    `INSERT INTO school_admins (user_id, school_id)
     VALUES (?, ?)`,
    [userId, schoolId],
  );
}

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

export async function createClasses(connection, schoolId, classes) {
  for (const className of classes) {
    const classCode = await generateUniqueClassCode(
      connection,
      schoolId,
      className,
    );

    await connection.query(
      `INSERT INTO classes 
       (school_id, class_name, class_code, class_order)
       VALUES (?, ?, ?, 0)`,
      [schoolId, className, classCode],
    );
  }
}

const DEFAULT_ROLE_PERMISSIONS = {
  school_admin: [
    "view_all_student",
    "add_student",
    "edit_student",
    "view_all_teacher",
    "add_teacher",
    "edit_teacher",
    "view_accountants",
    "add_accountant",
    "edit_accountants",
    "view_classes",
    "manage_classes",
    "edit_exam",
    "view_exam",
    "create_exam_timetable",
    "view_sections",
    "manage_sections",
    "view_exam_timetable",
    "assign_marks",
    "view_subjects",
    "edit_subject",
    "add_subject",
    "view_reports",
    "view_timetable",
    "manage_timetable",
    "view_marks",
    "manage_co_scholastic",
    "view_hw_from_student",
    "teacher_create_homework",
    "mark_student_attendance",
    "view_one_student_attendance",
    "view_one_teacher_attendance",
    "manage_exam_marks",
    "generate_marksheet",
    "generate_admit_card",
    "view_fees",
    "manage_fees",
    "manage_transport",
    "view_exam",
    "view_payments",
    "collect_payment",
    "generate_receipt",
    "notification_view",
    "notification_send",
    "view_one_teacher_attendance",
    "manage_school_settings",
    "manage_permissions",
    "mark_teacher_attendance",
    "view_all_teacher_attendance",
    "view_certificate",
    "manage_certificate",
  ],

  teacher: [
    "view_timetable",
    "view_exam",
    "view_one_teacher_attendance",
    "view_all_teacher",
    "teacher_create_homework",
    "view_exam",
    "view_marks",
    "manage_co_scholastic",
    "mark_student_attendance",
    "generate_marksheet",
    "generate_admit_card",
    "view_one_student_attendance",
    "view_exam_timetable",
    "assign_marks",
    "manage_exam_marks",
    "view_exam_timetable",
    "notification_view",
    "view_one_teacher_profile",
    "view_hw_from_student",
    "mark_teacher_attendance",
    "view_certificate",
    "manage_certificate",
  ],

  student: [
    "view_one_student_attendance",
    "view_exam_timetable",
    "view_timetable",
    "view_hw_from_student",
    "submit_homework",
    "notification_view",
    "view_one_student_profile",
    "view_certificate",
  ],

  accountant: [
    "view_all_student",
    "add_student",
    "edit_student",
    "view_all_teacher",
    "add_teacher",
    "edit_teacher",
    "view_accountants",
    "add_accountant",
    "edit_accountants",
    "view_classes",
    "manage_classes",
    "edit_exam",
    "view_exam",
    "create_exam_timetable",
    "view_sections",
    "manage_sections",
    "view_exam_timetable",
    "assign_marks",
    "view_subjects",
    "edit_subject",
    "add_subject",
    "view_reports",
    "view_timetable",
    "manage_timetable",
    "view_marks",
    "manage_co_scholastic",
    "view_hw_from_student",
    "teacher_create_homework",
    "mark_student_attendance",
    "view_one_student_attendance",
    "view_one_teacher_attendance",
    "manage_exam_marks",
    "generate_marksheet",
    "generate_admit_card",
    "view_fees",
    "manage_fees",
    "manage_transport",
    "view_exam",
    "view_payments",
    "collect_payment",
    "generate_receipt",
    "notification_view",
    "notification_send",
    "view_one_teacher_attendance",
    "mark_teacher_attendance",
    "view_all_teacher_attendance",
    "view_certificate",
    "manage_certificate",
  ],
};

async function assignDefaultPermissions(school_id) {
  for (const [role, keys] of Object.entries(DEFAULT_PERMISSIONS)) {
    // Get permission IDs from keys
    const permissionIds = await getPermissionIdsByKeys(keys);

    // Bulk insert
    const values = permissionIds.map((id) => [school_id, role, id]);
    await db.query(
      "INSERT INTO role_permissions (school_id, role, permission_id) VALUES ?",
      [values],
    );
  }
}

export async function seedRolePermissions(connection, schoolId) {
  // Step 1: Saari permissions fetch karo
  const [permissions] = await connection.query(
    `SELECT permission_id, \`key\` FROM permissions`,
  );

  // Step 2: Key se id map banao — easy lookup ke liye
  const permissionMap = {};
  permissions.forEach((p) => {
    permissionMap[p.key] = p.permission_id;
  });

  // Step 3: Har role ke liye insert karo
  const insertValues = [];

  for (const [role, permKeys] of Object.entries(DEFAULT_ROLE_PERMISSIONS)) {
    for (const key of permKeys) {
      const permissionId = permissionMap[key];
      if (permissionId) {
        insertValues.push([role, permissionId, schoolId]);
      }
    }
  }

  if (insertValues.length > 0) {
    await connection.query(
      `INSERT IGNORE INTO role_permissions (role, permission_id, school_id) VALUES ?`,
      [insertValues],
    );
  }
}

export async function updateSchool(connection, schoolId, data) {
  const fields = [];
  const values = [];

  if (data.school_name) {
    fields.push("school_name = ?");
    values.push(data.school_name);
  }

  if (data.email) {
    fields.push("email = ?");
    values.push(data.email);
  }

  if (data.phone) {
    fields.push("phone = ?");
    values.push(data.phone);
  }

  if (data.address) {
    fields.push("address = ?");
    values.push(data.address);
  }

  if (data.school_code) {
    fields.push("school_code = ?");
    values.push(data.school_code);
  }

  if (fields.length === 0) {
    throw new Error("No fields to update");
  }

  values.push(schoolId);

  await connection.query(
    `UPDATE schools SET ${fields.join(", ")} WHERE school_id = ?`,
    values,
  );
}

export async function getSuperAdminByEmail(email) {
  const [rows] = await db.query(
    `SELECT * FROM super_admin WHERE email = ? AND deleted_at IS NULL`,
    [email],
  );
  return rows[0] || null;
}

export async function createSuperAdmin({ name, email, password }) {
  const [result] = await db.query(
    `INSERT INTO super_admin (name, email, password) VALUES (?, ?, ?)`,
    [name, email, password],
  );

  return {
    super_admin_id: result.insertId,
    name,
    email,
  };
}

export async function insertGradeRules(school_id, rules) {
  const values = rules.map((rule) => [
    school_id,
    rule.min_percentage,
    rule.max_percentage,
    rule.grade,
    rule.grade_point,
  ]);

  await db.query(
    `
    INSERT INTO school_grade_rules 
      (school_id, min_percentage, max_percentage, grade, grade_point)
    VALUES ?
  `,
    [values],
  );
}

///////////////////////////////academic_year////////////////////////////////////////////////////////////

export async function createAcademicYearForSchool(
  connection,
  school_id,
  year_name,
  start_date,
  end_date,
) {
  await connection.query(
    `INSERT INTO academic_years (school_id, year_name, start_date, end_date, is_current, status)
     VALUES (?, ?, ?, ?, 1, 1)`,
    [school_id, year_name, start_date, end_date],
  );
}

// Create academic year
export async function createAcademicYear(school_id, data) {
  const { year_name, start_date, end_date } = data;
  const [result] = await db.query(
    `INSERT INTO academic_years (school_id, year_name, start_date, end_date, is_current, status)
     VALUES (?, ?, ?, ?, 0, 1)`,
    [school_id, year_name, start_date, end_date],
  );
  return result.insertId;
}

// Get current academic year
export async function getCurrentAcademicYear(school_id) {
  const [rows] = await db.query(
    `SELECT academic_year_id, year_name, start_date, end_date
     FROM academic_years
     WHERE school_id = ? AND is_current = 1 
     AND deleted_at IS NULL AND status = 1
     LIMIT 1`,
    [school_id],
  );
  return rows[0] || null;
}

// Get academic year by id
export async function getAcademicYearById(academic_year_id, school_id) {
  const [rows] = await db.query(
    `SELECT academic_year_id, year_name, start_date, end_date, is_current, status
     FROM academic_years
     WHERE academic_year_id = ? AND school_id = ? AND deleted_at IS NULL`,
    [academic_year_id, school_id],
  );
  return rows[0] || null;
}

export async function updateAcademicYear(academic_year_id, school_id, data) {
  const { year_name, start_date, end_date, status } = data;
  const [result] = await db.query(
    `UPDATE academic_years
     SET year_name = ?, start_date = ?, end_date = ?, status = ?, updated_at = CURRENT_TIMESTAMP
     WHERE academic_year_id = ? AND school_id = ? AND deleted_at IS NULL`,
    [year_name, start_date, end_date, status, academic_year_id, school_id],
  );
  return result.affectedRows;
}

// Set as current — pehle sab 0 phir ye 1
export async function setCurrentAcademicYear(academic_year_id, school_id) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    await conn.query(
      `UPDATE academic_years SET is_current = 0 
       WHERE school_id = ?`,
      [school_id],
    );

    await conn.query(
      `UPDATE academic_years SET is_current = 1, updated_at = CURRENT_TIMESTAMP
       WHERE academic_year_id = ? AND school_id = ? AND deleted_at IS NULL`,
      [academic_year_id, school_id],
    );

    await conn.commit();
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

// Get all schools with details
export async function getAllSchools() {
  const [rows] = await db.query(`
    SELECT 
      s.school_id,
      s.school_name,
      s.school_code,
      s.email,
      s.phone,
      s.address,
      s.status,
      s.created_at,
      s.updated_at,
      
      -- School Admin Details
      sa.admin_id,
      sa.designation,
      sa.status AS admin_status,
      u.user_id AS admin_user_id,
      u.name AS admin_name,
      u.user_email AS admin_email
      
    FROM schools s
    LEFT JOIN school_admins sa ON s.school_id = sa.school_id AND sa.status = 1
    LEFT JOIN users u ON sa.user_id = u.user_id
    ORDER BY s.created_at DESC
  `);
  return rows;
}

// Get all school admins with their school details
export async function getAllSchoolAdmins() {
  const [rows] = await db.query(`
    SELECT 
      sa.admin_id,
      sa.designation,
      sa.status AS admin_status,
      sa.created_at AS admin_created_at,
      u.user_id,
      u.name,
      u.user_email,
      u.status AS user_status,
      sc.school_id,
      sc.school_name,
      sc.school_code
    FROM school_admins sa
    JOIN users u ON sa.user_id = u.user_id
    JOIN schools sc ON sa.school_id = sc.school_id
    ORDER BY sa.created_at DESC
  `);
  return rows;
}

export async function getSchoolById(school_id) {
  const [rows] = await db.query(
    `
    SELECT 
      s.school_id,
      s.school_name,
      s.school_code,
      s.email,
      s.phone,
      s.address,
      s.status,
      s.created_at,
      s.updated_at
    FROM schools s
    WHERE s.school_id = ?
  `,
    [school_id],
  );
  return rows[0] || null;
}

export async function deleteSchool(school_id) {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    // Pehle check karo school exist karti hai ya nahi
    const [school] = await connection.query(
      `SELECT school_id FROM schools WHERE school_id = ?`,
      [school_id],
    );

    if (school.length === 0) {
      throw new Error("School not found");
    }

    // Users ko inactive karo (soft delete)
    await connection.query(`UPDATE users SET status = 0 WHERE school_id = ?`, [
      school_id,
    ]);

    // School ko inactive karo (soft delete)
    await connection.query(
      `UPDATE schools SET status = 0 WHERE school_id = ?`,
      [school_id],
    );

    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function restoreSchool(school_id) {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    // Check karo school exist karti hai ya nahi
    const [school] = await connection.query(
      `SELECT school_id, status FROM schools WHERE school_id = ?`,
      [school_id],
    );

    if (school.length === 0) {
      throw new Error("School not found");
    }

    if (school[0].status === 1) {
      throw new Error("School is already active");
    }

    // Users ko active karo
    await connection.query(`UPDATE users SET status = 1 WHERE school_id = ?`, [
      school_id,
    ]);

    // School ko active karo
    await connection.query(
      `UPDATE schools SET status = 1 WHERE school_id = ?`,
      [school_id],
    );

    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function getSchoolAdminById(admin_id) {
  const [rows] = await db.query(
    `
    SELECT 
      -- Admin Details
      sa.admin_id,
      sa.designation,
      sa.status AS admin_status,
      sa.created_at AS admin_created_at,
      sa.updated_at AS admin_updated_at,
      
      -- User Details
      u.user_id,
      u.name,
      u.user_email,
      u.role,
      u.status AS user_status,
      u.created_at AS user_created_at,
      
      -- School Details
      s.school_id,
      s.school_name,
      s.school_code,
      s.email AS school_email,
      s.phone AS school_phone,
      s.address AS school_address,
      s.status AS school_status,
      s.created_at AS school_created_at
      
    FROM school_admins sa
    JOIN users u ON sa.user_id = u.user_id
    JOIN schools s ON sa.school_id = s.school_id
    WHERE sa.admin_id = ?
  `,
    [admin_id],
  );
  return rows[0] || null;
}

export async function getAllSupportTickets(filters = {}) {
  let query = `
    SELECT 
      st.support_ticket_id,
      st.title,
      st.description,
      st.status,
      st.raised_by_role,
      st.created_at,
      st.updated_at,
      
      -- User Details
      u.user_id,
      u.name AS raised_by_name,
      u.user_email,
      
      -- School Details
      s.school_id,
      s.school_name
      
    FROM support_tickets st
    LEFT JOIN users u ON st.user_id = u.user_id
    LEFT JOIN schools s ON st.school_id = s.school_id
    WHERE st.deleted_at IS NULL
  `;

  const params = [];

  // Filter by role
  if (filters.raised_by_role) {
    query += ` AND st.raised_by_role = ?`;
    params.push(filters.raised_by_role);
  }

  // Filter by status
  if (filters.status) {
    query += ` AND st.status = ?`;
    params.push(filters.status);
  }

  // Filter by date (specific din)
  if (filters.date) {
    query += ` AND DATE(st.created_at) = ?`;
    params.push(filters.date);
  }

  // Filter by school
  if (filters.school_id) {
    query += ` AND st.school_id = ?`;
    params.push(filters.school_id);
  }

  query += ` ORDER BY st.created_at DESC`;

  const [rows] = await db.query(query, params);
  return rows;
}
