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
export async function getHomeworkById(homework_id, school_id) {
  const [rows] = await db.query(
    `SELECT homework_id, due_date, allow_submission
     FROM homeworks
     WHERE homework_id = ?
       AND school_id   = ?
       AND deleted_at  IS NULL
       AND status      = 1`,
    [homework_id, school_id],
  );
  return rows[0] || null;
}

export async function getHomeworkStudent(homework_id, student_id, school_id) {
  const [rows] = await db.query(
    `SELECT hs.*
     FROM homework_students hs
     JOIN homeworks h ON h.homework_id = hs.homework_id
     WHERE hs.homework_id = ?
       AND hs.student_id  = ?
       AND h.school_id    = ?
       AND hs.is_active   = 1
       AND hs.deleted_at  IS NULL`,
    [homework_id, student_id, school_id],
  );
  return rows[0] || null;
}

export async function submitHomework({
  homework_id,
  student_id,
  submission_pdf,
  submission_photos,
  remarks,
  status,
}) {
  await db.query(
    `UPDATE homework_students
     SET submission_file   = ?,
         submission_photos = ?,
         remarks           = ?,
         status            = ?,
         submitted_at      = NOW()
     WHERE homework_id = ?
       AND student_id  = ?
       AND is_active   = 1`,
    [submission_pdf, submission_photos, remarks, status, homework_id, student_id],
  );
}

export async function getStudentHomeworkSubjectWise(student_id, school_id) {
  const [rows] = await db.query(
    `SELECT
        sub.subject_id,
        sub.subject_name,
        h.homework_id,
        h.description,
        h.allow_submission,
        h.attachment,
        h.attachment_photos,
        DATE_FORMAT(h.due_date, '%Y-%m-%d') AS due_date,

        -- allow_submission=0 wale ke liye ye sab null aayenge kyunki homework_students mein entry hi nahi
        hs.status,
        hs.submitted_at,
        hs.remarks,
        hs.submission_file,
        hs.submission_photos

     FROM homeworks h
     JOIN subjects sub ON sub.subject_id = h.subject_id
     -- allow_submission=0 ke liye koi hs row nahi hogi, LEFT JOIN se NULL aayega
     LEFT JOIN homework_students hs
            ON hs.homework_id = h.homework_id
           AND hs.student_id  = ?
           AND hs.is_active   = 1
           AND hs.deleted_at  IS NULL

     WHERE h.school_id  = ?
       AND h.class_id   = (SELECT class_id   FROM students WHERE student_id = ?)
       AND h.section_id = (SELECT section_id FROM students WHERE student_id = ?)
       AND h.deleted_at IS NULL
       AND h.status     = 1

     ORDER BY sub.subject_name, h.due_date DESC`,
    [student_id, school_id, student_id, student_id],
  );
  return rows;
}

// ─────────────────────────────────────────────────────────────────────────────
// FETCH HELPERS
// ─────────────────────────────────────────────────────────────────────────────

// Academic fee installment fetch - student_id bhi laate hain security ke liye
export async function getFeeInstallmentById(student_fee_installment_id) {
  const [rows] = await db.query(
    `SELECT 
      sfi.id AS student_fee_installment_id,
      sfi.student_fee_id,
      sfi.installment_no,
      sfi.amount,
      sfi.end_due_date,
      sfi.status,
      sf.student_id,
      sf.fee_id,
      sf.academic_year
    FROM student_fee_installments sfi
    JOIN student_fees sf ON sf.id = sfi.student_fee_id
    WHERE sfi.id = ?
      AND sfi.deleted_at IS NULL`,
    [student_fee_installment_id]
  );
  return rows[0] || null;
}

// Transport installment fetch
export async function getTransportInstallmentById(student_transport_installment_id) {
  const [rows] = await db.query(
    `SELECT 
      sti.student_transport_installment_id,
      sti.student_transport_fee_id,
      sti.installment_no,
      sti.amount,
      sti.end_due_date,
      sti.status,
      stf.student_id,
      stf.transport_fee_id
    FROM student_transport_installments sti
    JOIN student_transport_fees stf ON stf.student_transport_fee_id = sti.student_transport_fee_id
    WHERE sti.student_transport_installment_id = ?
      AND sti.deleted_at IS NULL`,
    [student_transport_installment_id]
  );
  return rows[0] || null;
}

// Payment record fetch by ID
export async function getPaymentById(payment_id) {
  const [rows] = await db.query(
    `SELECT payment_id, student_id, school_id, amount, fine_amount, status
     FROM payments
     WHERE payment_id = ?`,
    [payment_id]
  );
  return rows[0] || null;
}

// ─────────────────────────────────────────────────────────────────────────────
// CREATE PENDING PAYMENT RECORDS
// ─────────────────────────────────────────────────────────────────────────────

// Academic fee - pending payment record insert
export async function createPendingFeePayment({
  school_id,
  student_id,
  fee_id,
  student_fee_installment_id,
  amount,
  fine_amount,
  razorpay_order_id,
  payment_gateway
}) {
  const [result] = await db.query(
    `INSERT INTO payments 
      (school_id, student_id, fee_id, student_fee_installment_id, 
       amount, fine_amount, payment_mode, status, 
       razorpay_order_id, payment_gateway)
     VALUES (?, ?, ?, ?, ?, ?, 'online', 'pending', ?, ?)`,
    [
      school_id, student_id, fee_id, student_fee_installment_id,
      amount, fine_amount,
      razorpay_order_id, payment_gateway
    ]
  );
  return result.insertId; // payment_id return hoga
}

// Transport fee - pending payment record insert
export async function createPendingTransportPayment({
  school_id,
  student_id,
  transport_fee_id,
  student_transport_installment_id,
  amount,
  fine_amount,
  razorpay_order_id,
  payment_gateway
}) {
  const [result] = await db.query(
    `INSERT INTO payments 
      (school_id, student_id, transport_fee_id, student_transport_installment_id,
       amount, fine_amount, payment_mode, status,
       razorpay_order_id, payment_gateway)
     VALUES (?, ?, ?, ?, ?, ?, 'online', 'pending', ?, ?)`,
    [
      school_id, student_id, transport_fee_id, student_transport_installment_id,
      amount, fine_amount,
      razorpay_order_id, payment_gateway
    ]
  );
  return result.insertId;
}

// ─────────────────────────────────────────────────────────────────────────────
// PAYMENT STATUS UPDATE (fail case)
// ─────────────────────────────────────────────────────────────────────────────
export async function updatePaymentStatus(payment_id, status, { razorpay_payment_id = null, razorpay_signature = null } = {}) {
  await db.query(
    `UPDATE payments 
     SET status = ?, razorpay_payment_id = ?, razorpay_signature = ?, updated_at = NOW()
     WHERE payment_id = ?`,
    [status, razorpay_payment_id, razorpay_signature, payment_id]
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPLETE FEE PAYMENT - DB Transaction
// 3 tables update hongi: payments, student_fee_installments, student_fees
// ─────────────────────────────────────────────────────────────────────────────
export async function completeFeePayment({
  payment_id,
  student_fee_installment_id,
  razorpay_payment_id,
  razorpay_signature,
  student_id,
  amount
}) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // 1. payments table - success mark karo
    await conn.query(
      `UPDATE payments 
       SET status = 'success', 
           razorpay_payment_id = ?, 
           razorpay_signature = ?,
           paid_on = NOW(),
           updated_at = NOW()
       WHERE payment_id = ?`,
      [razorpay_payment_id, razorpay_signature, payment_id]
    );

    // 2. student_fee_installments - paid mark karo
    await conn.query(
      `UPDATE student_fee_installments 
       SET status = 'paid', paid_on = NOW(), updated_at = NOW()
       WHERE id = ?`,
      [student_fee_installment_id]
    );

    // 3. student_fees - paid_amount badhao
    // pehle student_fee_id nikalo
    const [instRow] = await conn.query(
      `SELECT student_fee_id FROM student_fee_installments WHERE id = ?`,
      [student_fee_installment_id]
    );
    const student_fee_id = instRow[0]?.student_fee_id;

    if (student_fee_id) {
      await conn.query(
        `UPDATE student_fees 
         SET paid_amount = paid_amount + ?,
             status = CASE 
               WHEN (paid_amount + ?) >= assigned_amount THEN 'paid'
               WHEN (paid_amount + ?) > 0 THEN 'partial'
               ELSE 'pending'
             END,
             updated_at = NOW()
         WHERE id = ?`,
        [amount, amount, amount, student_fee_id]
      );
    }

    await conn.commit();
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPLETE TRANSPORT PAYMENT - DB Transaction
// 3 tables: payments, student_transport_installments, student_transport_fees
// ─────────────────────────────────────────────────────────────────────────────
export async function completeTransportPayment({
  payment_id,
  student_transport_installment_id,
  razorpay_payment_id,
  razorpay_signature,
  student_id,
  amount
}) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // 1. payments table - success
    await conn.query(
      `UPDATE payments 
       SET status = 'success', 
           razorpay_payment_id = ?, 
           razorpay_signature = ?,
           paid_on = NOW(),
           updated_at = NOW()
       WHERE payment_id = ?`,
      [razorpay_payment_id, razorpay_signature, payment_id]
    );

    // 2. student_transport_installments - paid
    await conn.query(
      `UPDATE student_transport_installments 
       SET status = 'paid', paid_on = NOW(), updated_at = NOW()
       WHERE student_transport_installment_id = ?`,
      [student_transport_installment_id]
    );

    // 3. student_transport_fees - paid_amount badhao
    const [instRow] = await conn.query(
      `SELECT student_transport_fee_id FROM student_transport_installments 
       WHERE student_transport_installment_id = ?`,
      [student_transport_installment_id]
    );
    const student_transport_fee_id = instRow[0]?.student_transport_fee_id;

    if (student_transport_fee_id) {
      await conn.query(
        `UPDATE student_transport_fees 
         SET paid_amount = paid_amount + ?,
             status = CASE 
               WHEN (paid_amount + ?) >= assigned_amount THEN 'paid'
               WHEN (paid_amount + ?) > 0 THEN 'partial'
               ELSE 'pending'
             END,
             updated_at = NOW()
         WHERE student_transport_fee_id = ?`,
        [amount, amount, amount, student_transport_fee_id]
      );
    }

    await conn.commit();
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}