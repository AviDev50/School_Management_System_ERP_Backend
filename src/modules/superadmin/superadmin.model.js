import db from "../../config/db.js";

export async function createSchool(
  connection,
  school_name,
  school_code,
  email,
  phone,
  address,
) {
  const [result] = await connection.query(
    `INSERT INTO schools 
     (school_name, school_code, email, phone, address)
     VALUES (?, ?, ?, ?, ?)`,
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

export async function getSchoolAdminProfile(userId, schoolId) {
  const [rows] = await db.query(
    `
    SELECT 
      u.user_id,
      u.name,
      u.user_email,
      u.role,
      u.status AS user_status,
      
      sa.admin_id,
      sa.designation,
      sa.status AS admin_status,

      s.school_id,
      s.school_name,
      s.email AS school_email,
      s.phone,
      s.address

    FROM users u
    INNER JOIN school_admins sa 
      ON sa.user_id = u.user_id
    INNER JOIN schools s 
      ON s.school_id = sa.school_id

    WHERE u.user_id = ?
      AND u.school_id = ?
      AND u.role = 'school_admin'
      AND u.status = 1
      AND sa.status = 1
    `,
    [userId, schoolId],
  );

  return rows[0];
}

// Default role permissions template
const DEFAULT_ROLE_PERMISSIONS = {
  school_admin: [
    "view_students",
    "add_student",
    "edit_student",
    "delete_student",
    "view_teachers",
    "add_teacher",
    "edit_teacher",
    "delete_teacher",
    "view_classes",
    "manage_classes",
    "view_sections",
    "manage_sections",
    "view_subjects",
    "view_timetable",
    "manage_timetable",
    "view_fees",
    "manage_fees",
    "view_payments",
    "collect_payment",
    "generate_receipt",
    "view_notices",
    "create_notice",
    "edit_notice",
    "manage_school_settings",
    "manage_users",
    "manage_transport",
    "add_accountant",
    "view_accountants",
    "edit_accountants",
    "view_hw_from_student",
    "teacher_create_homework",
    "submit_homework",
    "view_school_profile",
    "notification.send",
    "notification.delete",
    "manage_permissions",
    "notification.view",
    "view_school_admin_profile", ////need to add when new school register
  ],
  teacher: [
    "view_students",
    "view_timetable",
    "mark_attendance",
    "view_notices",
    "teacher_create_homework",
    "view_hw_from_student",
    "notification.view",
    "view_one_teacher_profile",
  ],
  accountant: [
    "view_students",
    "add_student",
    "edit_student",
    "delete_student",
    "view_teachers",
    "add_teacher",
    "edit_teacher",
    "delete_teacher",
    "view_classes",
    "manage_classes",
    "view_sections",
    "manage_sections",
    "view_subjects",
    "view_timetable",
    "manage_timetable",
    "view_fees",
    "manage_fees",
    "view_payments",
    "collect_payment",
    "generate_receipt",
    "view_notices",
    "create_notice",
    "edit_notice",
    "manage_school_settings",
    "manage_users",
    "manage_transport",
    "add_accountant",
    "view_accountants",
    "edit_accountants",
    "view_hw_from_student",
    "teacher_create_homework",
    "submit_homework",
    "view_school_profile",
    "notification.send",
    "notification.delete",
    // manage_permissions intentionally removed
    "notification.view",
  ],
  student: [
    "view_timetable",
    "view_notices",
    "submit_homework",
    "notification.view",
    "view_one_student_profile",
    "view_one_student_attendance",
  ],
};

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

export async function createAcademicYearForSchool(connection, school_id, year_name, start_date, end_date) {
  await connection.query(
    `INSERT INTO academic_years (school_id, year_name, start_date, end_date, is_current, status)
     VALUES (?, ?, ?, ?, 1, 1)`,
    [school_id, year_name, start_date, end_date]
  );
}

// Create academic year
export async function createAcademicYear(school_id, data) {
  const { year_name, start_date, end_date } = data;
  const [result] = await db.query(
    `INSERT INTO academic_years (school_id, year_name, start_date, end_date, is_current, status)
     VALUES (?, ?, ?, ?, 0, 1)`,
    [school_id, year_name, start_date, end_date]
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
    [school_id]
  );
  return rows[0] || null;
}

// Get academic year by id
export async function getAcademicYearById(academic_year_id, school_id) {
  const [rows] = await db.query(
    `SELECT academic_year_id, year_name, start_date, end_date, is_current, status
     FROM academic_years
     WHERE academic_year_id = ? AND school_id = ? AND deleted_at IS NULL`,
    [academic_year_id, school_id]
  );
  return rows[0] || null;
}

// Update academic year
export async function updateAcademicYear(academic_year_id, school_id, data) {
  const { year_name, start_date, end_date, status } = data;
  const [result] = await db.query(
    `UPDATE academic_years
     SET year_name = ?, start_date = ?, end_date = ?, status = ?, updated_at = CURRENT_TIMESTAMP
     WHERE academic_year_id = ? AND school_id = ? AND deleted_at IS NULL`,
    [year_name, start_date, end_date, status, academic_year_id, school_id]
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
      [school_id]
    );

    await conn.query(
      `UPDATE academic_years SET is_current = 1, updated_at = CURRENT_TIMESTAMP
       WHERE academic_year_id = ? AND school_id = ? AND deleted_at IS NULL`,
      [academic_year_id, school_id]
    );

    await conn.commit();
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}
