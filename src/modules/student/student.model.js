import db from "../../config/db.js";

// Checking here user_email exists excluding user
export async function checkuser_emailExistsExcludingUser(
  user_email,
  schoolId,
  excludeUserId,
  connection = null,
) {
  const conn = connection || (await db.getConnection());

  try {
    const [users] = await conn.query(
      "SELECT user_id FROM users WHERE user_email = ? AND school_id = ? AND user_id != ?",
      [user_email, schoolId, excludeUserId],
    );
    return users.length > 0;
  } finally {
    if (!connection) conn.release();
  }
}

// Checking here admission number exists excluding student
export async function checkAdmissionNoExistsExcludingStudent(
  admissionNo,
  schoolId,
  excludeStudentId,
  connection = null,
) {
  const conn = connection || (await db.getConnection());

  try {
    const [students] = await conn.query(
      "SELECT student_id FROM students WHERE admission_no = ? AND school_id = ? AND student_id != ?",
      [admissionNo, schoolId, excludeStudentId],
    );
    return students.length > 0;
  } finally {
    if (!connection) conn.release();
  }
}

export async function getStudentAttendanceForStudentSideService(
  school_id,
  student_id,
) {
  return await studentModel.getStudentAttendanceByStudentId(
    school_id,
    student_id,
  );
}

export async function getStudentAttendanceByStudentId(school_id, student_id) {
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
    [school_id, student_id],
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

///////////////////////////student side fee payment/////////////////////////////
// Reuse existing functions from collectFeePaymentService: for verify payment
// - getPendingInstallments
// - getStudentFeeRecord
// - markInstallmentsPaid
// - updateStudentFeeSummary

// Create pending payment entry
export async function createPendingPayment(connection, data) {
  const {
    school_id,
    student_id,
    fee_id,
    student_fee_installment_id,
    amount,
    fine_amount,
    payment_mode,
    payment_gateway,
    status,
    razorpay_order_id,
  } = data;

  const query = `
    INSERT INTO payments (
      school_id,
      student_id,
      fee_id,
      student_fee_installment_id,
      amount,
      fine_amount,
      payment_mode,
      payment_gateway,
      status,
      razorpay_order_id,
      created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
  `;

  const [result] = await connection.query(query, [
    school_id,
    student_id,
    fee_id,
    student_fee_installment_id,
    amount,
    fine_amount,
    payment_mode,
    payment_gateway,
    status,
    razorpay_order_id,
  ]);

  return result.insertId;
}

// Store mapping of payment to multiple installments (temporary table needed)
export async function storePaymentInstallments(
  connection,
  payment_id,
  installment_ids,
) {
  // This is optional - for tracking which installments are part of this payment
  // You can create a junction table: payment_installments
  // For now, we'll skip this or use JSON in remarks field

  const remarks = JSON.stringify({ installment_ids });

  await connection.query(
    `UPDATE payments SET remarks = ? WHERE payment_id = ?`,
    [remarks, payment_id],
  );
}

// Get payment by Razorpay order ID
export async function getPaymentByOrderId(
  connection,
  razorpay_order_id,
  school_id,
) {
  const query = `
    SELECT 
      payment_id,
      school_id,
      student_id,
      fee_id,
      amount,
      fine_amount,
      payment_mode,
      status,
      razorpay_order_id,
      remarks,
      created_at
    FROM payments
    WHERE razorpay_order_id = ?
      AND school_id = ?
      AND deleted_at IS NULL
    LIMIT 1
  `;

  const [rows] = await connection.query(query, [razorpay_order_id, school_id]);
  return rows[0] || null;
}

// Update payment to success
export async function updatePaymentSuccess(connection, data) {
  const {
    payment_id,
    razorpay_payment_id,
    razorpay_signature,
    transaction_ref,
  } = data;

  const query = `
    UPDATE payments
    SET 
      status = 'success',
      razorpay_payment_id = ?,
      razorpay_signature = ?,
      transaction_ref = ?,
      paid_on = NOW(),
      updated_at = NOW()
    WHERE payment_id = ?
  `;

  const [result] = await connection.query(query, [
    razorpay_payment_id,
    razorpay_signature,
    transaction_ref,
    payment_id,
  ]);

  return result.affectedRows > 0;
}

// Mark payment as failed
export async function markPaymentFailed(connection, razorpay_order_id, reason) {
  const query = `
    UPDATE payments
    SET 
      status = 'failed',
      updated_at = NOW()
      -- ✅ Remarks ko touch mat karo
    WHERE razorpay_order_id = ?
  `;
  await connection.query(query, [reason, razorpay_order_id]);
}

// Get student basic info
export async function getStudentBasicInfo(student_id, school_id) {
  const query = `
    SELECT 
      s.student_id,
      u.name,
      s.admission_no,
      c.class_name,
      sec.section_name
    FROM students s
    JOIN users u ON s.user_id = u.user_id
    JOIN classes c ON s.class_id = c.class_id
    JOIN sections sec ON s.section_id = sec.section_id
    WHERE s.student_id = ?
      AND s.school_id = ?
      AND s.deleted_at IS NULL
  `;

  const [rows] = await db.query(query, [student_id, school_id]);
  return rows[0] || null;
}

// Get payment history
export async function getPaymentHistory({
  school_id,
  student_id,
  academic_year,
  limit,
  status,
}) {
  let query = `
    SELECT 
      p.payment_id,
      p.amount,
      p.fine_amount,
      p.payment_mode,
      p.payment_gateway,
      p.transaction_ref,
      p.razorpay_order_id,
      p.razorpay_payment_id,
      p.status,
      p.paid_on,
      p.created_at,
      
      -- Fee details
      fh.head_name as fee_head_name,
      sf.academic_year,
      
      -- Installment details
      sfi.installment_no
      
    FROM payments p
    
    JOIN fees f ON p.fee_id = f.fee_id
    JOIN fee_heads fh ON f.fee_head_id = fh.fee_head_id
    
    LEFT JOIN student_fees sf 
      ON sf.fee_id = f.fee_id 
      AND sf.student_id = p.student_id
    
    LEFT JOIN student_fee_installments sfi 
      ON p.student_fee_installment_id = sfi.id
    
    WHERE p.school_id = ?
      AND p.student_id = ?
      AND p.deleted_at IS NULL
  `;

  const params = [school_id, student_id];

  // Add optional filters
  if (academic_year) {
    query += ` AND sf.academic_year = ?`;
    params.push(academic_year);
  }

  if (status) {
    query += ` AND p.status = ?`;
    params.push(status);
  }

  // Order by latest first
  query += ` ORDER BY p.created_at DESC`;

  // Limit results
  if (limit) {
    query += ` LIMIT ?`;
    params.push(limit);
  }

  const [rows] = await db.query(query, params);
  return rows;
}

// Get payment by order ID for webhook (no school_id filter)
export async function getPaymentByOrderIdWebhook(
  connection,
  razorpay_order_id,
) {
  const query = `
    SELECT 
      payment_id,
      school_id,
      student_id,
      fee_id,
      student_fee_installment_id,
      amount,
      fine_amount,
      status,
      razorpay_order_id,
      remarks,
      created_at
    FROM payments
    WHERE razorpay_order_id = ?
      AND deleted_at IS NULL
    LIMIT 1
  `;

  const [rows] = await connection.query(query, [razorpay_order_id]);
  return rows[0] || null;
}

// student.model.js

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
