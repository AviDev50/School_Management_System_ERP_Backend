import db from "../../config/db.js";

export async function getStudentFeeId(
  student_id,
  fee_id,
  academic_year,
  connection,
) {
  try {
    const [rows] = await db.query(
      "SELECT id FROM student_fees WHERE student_id = ? AND fee_id = ? AND academic_year = ? AND deleted_at IS NULL",
      [student_id, fee_id, academic_year],
    );
    return rows[0]?.id;
  } catch (error) {
    console.error("Error in getStudentFeeId:", error);
    throw error;
  }
}

export async function getFeeByClassAndFeeHead(
  school_id,
  class_id,
  fee_head_id,
  academic_year,
  connection,
) {
  const query = `
    SELECT 
      f.fee_id,
      f.school_id,
      f.class_id,
      f.fee_head_id,
      f.base_amount,
      f.fee_frequency,
      f.total_amount,
      f.academic_year,
      f.status,
      fh.head_name,
      fh.head_code,
      fh.is_mandatory,
      c.class_name
    FROM fees f
    INNER JOIN fee_heads fh ON f.fee_head_id = fh.fee_head_id
    INNER JOIN classes c ON f.class_id = c.class_id
    WHERE f.school_id = ?
      AND f.class_id = ?
      AND f.fee_head_id = ?
      AND f.academic_year = ?
      AND f.status = 1
      AND f.deleted_at IS NULL
    LIMIT 1
  `;

  try {
    const [rows] = await connection.query(query, [
      school_id,
      class_id,
      fee_head_id,
      academic_year,
    ]);
    return rows.length > 0 ? rows[0] : null;
  } catch (error) {
    console.error("Error in getFeeByClassAndFeeHead:", error);
    throw error;
  }
}

//old without school_id
// export async function assignFeeToSingleStudent(
//   student_id,
//   fee_id,
//   academic_year,
//   class_id,
//   school_id,
//   assigned_amount,
//   connection,
//   assigned_on = null
// ) {
//   const query = `
//     INSERT INTO student_fees (
//       student_id,
//       fee_id,
//       academic_year,
//       class_id,
//       school_id,
//       assigned_amount,
//       paid_amount,
//       status,
//       assigned_on
//     ) VALUES (?, ?, ?, ?, ?, 0.00, 'pending', ?)
//     ON DUPLICATE KEY UPDATE
//       assigned_amount = VALUES(assigned_amount),
//       assigned_on = VALUES(assigned_on),
//       updated_at = CURRENT_TIMESTAMP
//   `;

//   //here we Convert date to proper string format
//   let assignmentDate;
//   if (assigned_on) {
//     // If assigned_on is a Date object, convert to YYYY-MM-DD
//     if (assigned_on instanceof Date) {
//       assignmentDate = assigned_on.toISOString().split('T')[0];
//     } else {
//       // If it's already a string, use it as is
//       assignmentDate = assigned_on;
//     }
//   } else {
//     //here we use Default to current date
//     assignmentDate = new Date().toISOString().split('T')[0];
//   }

//   try {
//     const [result] = await connection.query(query, [
//       student_id,
//       fee_id,
//       academic_year,
//       class_id,
//       parseFloat(assigned_amount), // Ensure it's a number
//       assignmentDate
//     ]);

//     //here we Get the inserted/updated record
//     const student_fee_id = result.insertId || await getStudentFeeId(student_id, fee_id, academic_year,connection);

//     const [studentFee] = await connection.query(
//       'SELECT * FROM student_fees WHERE id = ?',
//       [student_fee_id]
//     );

//     return studentFee[0];
//   } catch (error) {
//     console.error('Error in assignFeeToSingleStudent:', error);
//     throw error;
//   }
// }

//new with school -id
export async function assignFeeToSingleStudent(
  student_id,
  fee_id,
  academic_year,
  class_id,
  school_id, // ← add karo
  assigned_amount,
  connection,
  assigned_on = null,
) {
  const query = `
    INSERT INTO student_fees (
      student_id,
      fee_id,
      academic_year,
      class_id,
      school_id,        
      assigned_amount,
      paid_amount,
      status,
      assigned_on
    ) VALUES (?, ?, ?, ?, ?, ?, 0.00, 'pending', ?)
    ON DUPLICATE KEY UPDATE
      assigned_amount = VALUES(assigned_amount),
      assigned_on = VALUES(assigned_on),
      updated_at = CURRENT_TIMESTAMP
  `;

  // date conversion same as before
  let assignmentDate;
  if (assigned_on) {
    if (assigned_on instanceof Date) {
      assignmentDate = assigned_on.toISOString().split("T")[0];
    } else {
      assignmentDate = assigned_on;
    }
  } else {
    assignmentDate = new Date().toISOString().split("T")[0];
  }

  try {
    const [result] = await connection.query(query, [
      student_id,
      fee_id,
      academic_year,
      class_id,
      school_id, // ← add karo
      parseFloat(assigned_amount),
      assignmentDate,
    ]);

    const student_fee_id =
      result.insertId ||
      (await getStudentFeeId(student_id, fee_id, academic_year, connection));

    const [studentFee] = await connection.query(
      "SELECT * FROM student_fees WHERE id = ?",
      [student_fee_id],
    );

    return studentFee[0];
  } catch (error) {
    console.error("Error in assignFeeToSingleStudent:", error);
    throw error;
  }
}

export async function getFeeInstallmentTemplate(fee_id, connection) {
  console.log("getFeeInstallmentTemplate fee_id:", fee_id, typeof fee_id);

  const query = `
    SELECT 
      fi.id,
      fi.fee_id,
      fi.installment_no,
      fi.amount,
      fi.start_due_date,  
      fi.end_due_date, 
      fi.created_at
    FROM fee_installments fi
    WHERE fi.fee_id = ?
      AND fi.deleted_at IS NULL
    ORDER BY fi.installment_no ASC
  `;

  try {
    const [rows] = await connection.query(query, [fee_id]);
    return rows;
  } catch (error) {
    console.error("Error in getFeeInstallmentTemplate:", error);
    throw error;
  }
}

/**
 * here we Create student installments from template
 * Creates student_fee_installments records based on the fee installment template
 *
 * @param {number} student_fee_id - Student Fee ID
 * @param {Array} template - Array of installment templates from getFeeInstallmentTemplate
 * @returns {Promise<Array>} Array of created installment records
 */
export async function createStudentInstallmentsFromTemplate(
  student_fee_id,
  template,
  connection = null,
) {
  if (!Array.isArray(template) || template.length === 0) {
    return []; // If we have nothing to insert, but API should not fail
  }

  const values = template.map((inst) => [
    student_fee_id,
    inst.installment_no,
    inst.amount,
    inst.start_due_date, // ✅ Changed
    inst.end_due_date, // ✅ Added
    "pending",
  ]);

  const query = `
    INSERT INTO student_fee_installments (
      student_fee_id,
      installment_no,
      amount,
      start_due_date,         -- ✅ Changed
      end_due_date,           -- ✅ Added
      status
    ) VALUES ?
    ON DUPLICATE KEY UPDATE
      amount = VALUES(amount),
      start_due_date = VALUES(start_due_date),    -- ✅ Changed
      end_due_date = VALUES(end_due_date),        -- ✅ Added
      updated_at = CURRENT_TIMESTAMP
  `;

  try {
    const [result] = await connection.query(query, [values]);

    // Retrieve all created installments
    const [installments] = await connection.query(
      `SELECT * FROM student_fee_installments 
       WHERE student_fee_id = ? 
       ORDER BY installment_no ASC`,
      [student_fee_id],
    );

    return installments;
  } catch (error) {
    console.error("Error in createStudentInstallmentsFromTemplate:", error);
    throw error;
  }
}
