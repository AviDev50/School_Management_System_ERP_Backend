import db from "../../config/db.js";

// export async function findSuperAdminByEmail(email) {
//   const [rows] = await db.query(
//     "SELECT * FROM super_admin WHERE email = ?",
//     [email]
//   );
//   return rows[0] || null;
// }

// export async function createSuperAdmin(data) {
//   const { name, email, password } = data;

//   const [result] = await db.query(
//     `INSERT INTO super_admin (name, email, password)
//      VALUES (?, ?, ?)`,
//     [name, email, password]
//   );

//   return result.insertId;
// }

export async function createSchool(conn,school_name,email,phone,address) {
  const [result] = await conn.query(
    "INSERT INTO schools (school_name,email,phone,address) VALUES (?, ?, ?, ?)",
    [school_name,email,phone,address]
  );
  return result.insertId;
}

export async function getUserByEmail(conn, user_email) {
  const [rows] = await conn.query(
    "SELECT user_id FROM users WHERE user_email = ?",
    [user_email]
  );
  return rows[0];
}

export async function createUser(conn, data) {
  const {schoolId,name, user_email, password} = data;

  const [result] = await conn.query(
    `INSERT INTO users (name, user_email, password,school_id)
     VALUES (?, ?, ?, ?)`,
    [name, user_email, password,schoolId]
  );

  return result.insertId;
}

export async function createSchoolAdmin(conn, userId, schoolId) {
  await conn.query(
    `INSERT INTO school_admins (user_id, school_id)
     VALUES (?, ?)`,
    [userId, schoolId]
  );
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
    [userId, schoolId]
  );

  return rows[0];
}
