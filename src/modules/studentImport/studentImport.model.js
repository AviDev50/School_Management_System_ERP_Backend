import db from '../../config/db.js';
import bcrypt from 'bcrypt';

// School exist check
export async function checkSchoolExists(school_id) {
  const [rows] = await db.query(
    `SELECT school_id FROM schools WHERE school_id = ? AND status = 1`,
    [school_id]
  );
  return rows.length > 0;
}

// Classes fetch
export async function getClassesBySchool(school_id) {
  const [rows] = await db.query(
    `SELECT class_id, class_name FROM classes WHERE school_id = ? AND status = 1`,
    [school_id]
  );
  return rows;
}

// Sections fetch
export async function getSectionsBySchool(school_id) {
  const [rows] = await db.query(
    `SELECT section_id, class_id, section_name FROM sections WHERE school_id = ? AND status = 1`,
    [school_id]
  );
  return rows;
}

// All emails fetch (global unique check)
export async function getAllEmails() {
  const [rows] = await db.query(
    `SELECT user_email FROM users`
  );
  return rows;
}

// Admission number generate
async function generateAdmissionNo(school_id, connection) {
  // schools table mein admission_seq increment karo
  await connection.query(
    `UPDATE schools SET admission_seq = admission_seq + 1 WHERE school_id = ?`,
    [school_id]
  );

  const [rows] = await connection.query(
    `SELECT admission_seq FROM schools WHERE school_id = ?`,
    [school_id]
  );

  const seq = rows[0].admission_seq.toString().padStart(4, '0');
  return `ADM-${school_id}-${seq}`;
  // Example: ADM-8-0001, ADM-8-0002
}

// DOB convert DD-MM-YYYY to YYYY-MM-DD (MySQL format)
function convertDob(dob) {
  const [day, month, year] = dob.toString().trim().split('-');
  return `${year}-${month}-${day}`;
}

// DD-MM-YYYY → YYYY-MM-DD (MySQL format)
function convertDobForDB(dob) {
  const [day, month, year] = dob.split('-');
  return `${year}-${month}-${day}`;
}

// Bulk insert - transaction mein
export async function bulkInsertStudents(validRows, school_id) {
  const connection = await db.getConnection();
  
  let inserted = 0;
  let failed = 0;
  const failedRows = [];

  try {
    await connection.beginTransaction();

  for (const row of validRows) {
  try {
    await connection.beginTransaction(); // transaction row level pe shuru karo

    const hashedPassword = await bcrypt.hash(row.password.toString(), 10);

    const [userResult] = await connection.query(
      `INSERT INTO users (school_id, name, user_email, password, role, status)
       VALUES (?, ?, ?, ?, 'student', 1)`,
      [school_id, row.name.toString().trim(), row.email, hashedPassword]
    );

    const user_id = userResult.insertId;
    const admission_no = await generateAdmissionNo(school_id, connection);
    const dob = convertDobForDB(row.dob);

    await connection.query(
      `INSERT INTO students (
        school_id, user_id, class_id, section_id,
        admission_no, roll_no, gender, dob,
        mobile_number, father_name, mother_name,
        address, city, state, pincode,
        religion, blood_group, category,
        aadhar_number, father_mobile, father_occupation,
        mother_mobile, mother_occupation,
        guardian_name, emergency_contact_number,
        academic_year, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        school_id, user_id, row.class_id, row.section_id,
        admission_no, row.roll_no.toString().trim(), row.gender.toLowerCase().trim(), dob,
        row.mobile_number.toString().trim(), row.father_name.toString().trim(), row.mother_name.toString().trim(),
        row.address.toString().trim(), row.city.toString().trim(), row.state.toString().trim(), row.pincode.toString().trim(),
        row.religion.toString().trim(), row.blood_group.toString().trim(), row.category.toString().trim(),
        row.aadhar_number.toString().trim(), row.father_mobile.toString().trim(), row.father_occupation.toString().trim(),
        row.mother_mobile.toString().trim(), row.mother_occupation.toString().trim(),
        row.guardian_name.toString().trim(), row.emergency_contact_number.toString().trim(),
        row.academic_year
      ]
    );

    await connection.commit(); // dono insert sahi — commit karo
    inserted++;

  } catch (rowError) {
    await connection.rollback(); // user ya student koi bhi fail — dono rollback
    console.error(`Row insert failed: ${row.email}`, rowError.message);
    failed++;
    failedRows.push({
      email: row.email,
      error: rowError.message
    });
  }
}

    await connection.commit();

    return {
      inserted,
      failed,
      failedRows
    };

  } catch (error) {
    await connection.rollback();
    throw new Error(`Bulk insert failed: ${error.message}`);
  } finally {
    connection.release();
  }
}