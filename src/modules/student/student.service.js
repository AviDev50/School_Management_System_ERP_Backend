import db from "../../config/db.js";
import bcrypt from "bcrypt";
import * as studentModel from "./student.model.js";
import crypto from "crypto";
import Razorpay from "razorpay";
import * as schoolAdminModel from "../schooladmin/schooladmin.model.js";

export async function getStudentAttendanceForStudentSideService(
  school_id,
  student_id,
) {
  return await studentModel.getStudentAttendanceByStudentId(
    school_id,
    student_id,
  );
}

///////////////homework/////////////////////////////////////////////////////////////////
export async function submitHomework(req) {
  const { homework_id } = req.body;
  const { student_id, school_id } = req.user;

  if (!homework_id) {
    throw new Error("Homework ID required");
  }

  const mapping = await studentModel.getHomeworkStudent(
    homework_id,
    student_id,
    school_id,
  );

  if (!mapping) {
    throw new Error("Homework not assigned to this student");
  }

  if (mapping.status === "submitted" || mapping.status === "checked") {
    throw new Error("Homework already submitted");
  }

  if (mapping.is_active !== 1) {
    throw new Error("Homework not assigned to this student");
  }

  // 🔹 Single PDF — optional, null bhi allowed
  const attachment = req.file ? req.file.path.replace(/\\/g, "/") : null;

  await studentModel.submitHomework({
    homework_id,
    student_id,
    attachment,
  });

  return {
    homework_id,
    submitted_file: attachment ? true : false,
  };
}

export async function getStudentHomeworkSubjectWiseService({
  student_id,
  school_id,
  baseUrl,
}) {
  if (!student_id) throw new Error("Student ID missing");
  if (!school_id) throw new Error("School ID missing");

  const rows = await studentModel.getStudentHomeworkSubjectWise(
    student_id,
    school_id,
  );

  return rows.map((hw) => ({
    subject_id: hw.subject_id,
    subject_name: hw.subject_name,
    homework_id: hw.homework_id,
    description: hw.description,
    due_date: hw.due_date,
    status: hw.status,
    submitted_at: hw.submitted_at,

    // Teacher ki PDF — optional
    attachment: hw.attachment
      ? { type: "pdf", url: `${baseUrl}/${hw.attachment}` }
      : null,

    // Student ki submitted PDF — optional
    submitted_file: hw.submission_file
      ? { type: "pdf", url: `${baseUrl}/${hw.submission_file}` }
      : null,
  }));
}

// // Helper function - Fine calculation (reuse from existing code)
// function calculateFine(installment, fineRule) {
//   if (!fineRule || !installment.end_due_date) return 0;

//   const dueDate = new Date(installment.end_due_date);
//   const today = new Date();

//   dueDate.setHours(0, 0, 0, 0);
//   today.setHours(0, 0, 0, 0);

//   const daysOverdue = Math.floor((today - dueDate) / (1000 * 60 * 60 * 24));
//   const gracePeriod = parseInt(fineRule.grace_period_days) || 0;

//   if (daysOverdue <= gracePeriod) return 0;

//   const effectiveDaysOverdue = daysOverdue - gracePeriod;
//   const installmentAmount = parseFloat(installment.amount) || 0;
//   const fineAmount = parseFloat(fineRule.fine_amount) || 0;
//   const maxCap = parseFloat(fineRule.max_fine_cap) || 0;

//   let calculatedFine = 0;

//   switch (fineRule.fine_type) {
//     case 'per_day':
//       calculatedFine = effectiveDaysOverdue * fineAmount;
//       break;
//     case 'flat_monthly':
//       const monthsOverdue = Math.ceil(effectiveDaysOverdue / 30);
//       calculatedFine = monthsOverdue * fineAmount;
//       break;
//     case 'percentage':
//       calculatedFine = (installmentAmount * fineAmount) / 100;
//       break;
//     default:
//       calculatedFine = 0;
//   }

//   if (maxCap > 0 && calculatedFine > maxCap) {
//     calculatedFine = maxCap;
//   }

//   return parseFloat(calculatedFine.toFixed(2));
// }
///////////////////////////student side fee payment/////////////////////////////

// Initialize Razorpay
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

export async function initiatePaymentService({
  school_id,
  student_id,
  installment_ids,
  academic_year,
  user_id,
}) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Verify student
    const student = await schoolAdminModel.verifyStudent(
      connection,
      student_id,
      school_id,
    );
    if (!student) {
      throw new Error("Student not found");
    }

    // 2. Fetch pending installments
    const installments = await schoolAdminModel.getPendingInstallments(
      connection,
      installment_ids,
    );

    if (installments.length === 0) {
      throw new Error("No pending installments found");
    }

    if (installments.length !== installment_ids.length) {
      throw new Error("Some installments are already paid or invalid");
    }

    // 3. Get student_fee_id (should be same for all installments in one payment)
    const uniqueStudentFeeIds = [
      ...new Set(installments.map((i) => i.student_fee_id)),
    ];
    if (uniqueStudentFeeIds.length !== 1) {
      throw new Error("Selected installments belong to different fee records");
    }
    const student_fee_id = uniqueStudentFeeIds[0];

    // 4. Get fee record
    const feeRecord = await schoolAdminModel.getStudentFeeRecord(
      connection,
      student_fee_id,
      student_id,
    );
    if (!feeRecord) {
      throw new Error("Fee record not found");
    }

    // 5. Get fine rule and calculate amounts
    const fineRule = await schoolAdminModel.getActiveFineRule(
      connection,
      school_id,
      feeRecord.fee_head_id,
    );

    let totalAmount = 0;
    let totalFine = 0;

    for (const inst of installments) {
      const amount = parseFloat(inst.amount);
      const fine = calculateFine(inst, fineRule);
      totalAmount += amount;
      totalFine += fine;
    }

    const grandTotal = totalAmount + totalFine;
    const amountInPaise = Math.round(grandTotal * 100); // Razorpay expects amount in paise

    // 6. Create Razorpay order
    const razorpayOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
      notes: {
        school_id,
        student_id,
        fee_head: feeRecord.head_name,
        academic_year: academic_year || feeRecord.academic_year,
      },
    });

    // 7. Create payment entry in database (status = pending)
    const paymentId = await studentModel.createPendingPayment(connection, {
      school_id,
      student_id,
      fee_id: feeRecord.fee_id,
      student_fee_installment_id: installments[0].id, // First installment
      amount: totalAmount,
      fine_amount: totalFine,
      payment_mode: "online",
      payment_gateway: "razorpay",
      status: "pending",
      razorpay_order_id: razorpayOrder.id,
    });

    // 8. Store installment IDs mapping (for later verification)
    await studentModel.storePaymentInstallments(
      connection,
      paymentId,
      installment_ids,
    );

    await connection.commit();

    // 9. Return data for frontend
    return {
      order_id: razorpayOrder.id,
      amount: grandTotal,
      amount_in_paise: amountInPaise,
      currency: "INR",
      razorpay_key: process.env.RAZORPAY_KEY_ID,
      payment_id: paymentId,

      // Additional info for display
      student_name: student.name || "Student",
      fee_head: feeRecord.head_name,
      installments_count: installments.length,
      breakdown: {
        fee_amount: totalAmount,
        fine_amount: totalFine,
        total: grandTotal,
      },
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function verifyPaymentService({
  razorpay_order_id,
  razorpay_payment_id,
  razorpay_signature,
  school_id,
  student_id,
}) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Verify Razorpay signature (Security check)
    // const generatedSignature = crypto
    //   .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    //   .update(razorpay_order_id + '|' + razorpay_payment_id)
    //   .digest('hex');

    // if (generatedSignature !== razorpay_signature) {
    //   throw new Error('Invalid payment signature. Payment verification failed.');
    // }

    // 2. Fetch payment record from database
    const payment = await studentModel.getPaymentByOrderId(
      connection,
      razorpay_order_id,
      school_id,
    );

    if (!payment) {
      throw new Error("Payment record not found");
    }

    if (payment.status === "success") {
      throw new Error("Payment already processed");
    }

    // 3. Fetch installments for this payment
    let installmentIds = [];

    try {
      const remarksData = JSON.parse(payment.remarks || "{}");
      installmentIds = remarksData.installment_ids || [];
    } catch (parseError) {
      console.error("Remarks parse error:", parseError);
      console.log("Raw remarks:", payment.remarks);

      // Fallback: Extract from database differently
      // Or throw error
      throw new Error("Invalid payment data format");
    }

    if (installmentIds.length === 0) {
      throw new Error("No installments found for this payment");
    }

    const installments = await schoolAdminModel.getPendingInstallments(
      connection,
      installmentIds,
    );

    if (installments.length === 0) {
      throw new Error("Installments already paid or not found");
    }

    // 4. Get fee record
    const student_fee_id = installments[0].student_fee_id;
    const feeRecord = await schoolAdminModel.getStudentFeeRecord(
      connection,
      student_fee_id,
      payment.student_id,
    );

    if (!feeRecord) {
      throw new Error("Fee record not found");
    }

    // 5. Update payment record (pending → success)
    await studentModel.updatePaymentSuccess(connection, {
      payment_id: payment.payment_id,
      razorpay_payment_id,
      razorpay_signature,
      transaction_ref: razorpay_payment_id,
    });

    // 6. Mark installments as paid
    await schoolAdminModel.markInstallmentsPaid(connection, installmentIds);

    // 7. Update student_fees summary
    const totalAmount = parseFloat(payment.amount);
    const newPaidAmount = parseFloat(feeRecord.paid_amount) + totalAmount;

    let newStatus = "pending";
    if (newPaidAmount >= parseFloat(feeRecord.assigned_amount)) {
      newStatus = "paid";
    } else if (newPaidAmount > 0) {
      newStatus = "partial";
    }

    await schoolAdminModel.updateStudentFeeSummary(
      connection,
      student_fee_id,
      newPaidAmount,
      newStatus,
    );

    await connection.commit();

    // 8. Return success response
    return {
      payment_id: payment.payment_id,
      receipt_no: `RCP/${new Date().getFullYear()}/${String(payment.payment_id).padStart(6, "0")}`,
      amount: parseFloat(payment.amount),
      fine_amount: parseFloat(payment.fine_amount),
      total_amount:
        parseFloat(payment.amount) + parseFloat(payment.fine_amount),
      payment_mode: "online",
      payment_gateway: "razorpay",
      razorpay_payment_id,
      status: "success",
      installments_paid: installments.length,
      fee_head: feeRecord.head_name,
      academic_year: feeRecord.academic_year,
    };
  } catch (error) {
    await connection.rollback();

    // Mark payment as failed in database
    try {
      await studentModel.markPaymentFailed(
        connection,
        razorpay_order_id,
        error.message,
      );
    } catch (updateError) {
      console.error("Failed to mark payment as failed:", updateError);
    }

    throw error;
  } finally {
    connection.release();
  }
}

export async function getPaymentHistoryService({
  school_id,
  student_id,
  academic_year,
  limit = 20,
  status,
}) {
  try {
    // 1. Get student info
    const studentInfo = await studentModel.getStudentBasicInfo(
      student_id,
      school_id,
    );

    if (!studentInfo) {
      throw new Error("Student not found");
    }

    // ✅ 1.5 Get school info (NEW)
    const schoolInfo = await studentModel.getSchoolInfo(school_id);

    // 2. Fetch payment history
    const payments = await studentModel.getPaymentHistory({
      school_id,
      student_id,
      academic_year,
      limit,
      status,
    });

    // 3. Calculate summary
    const summary = {
      total_payments: payments.length,
      total_amount_paid: 0,
      total_fine_paid: 0,
      grand_total: 0,
      successful_payments: 0,
      failed_payments: 0,
      pending_payments: 0,
    };

    payments.forEach((payment) => {
      const amount = parseFloat(payment.amount) || 0;
      const fine = parseFloat(payment.fine_amount) || 0;

      summary.total_amount_paid += amount;
      summary.total_fine_paid += fine;
      summary.grand_total += amount + fine;

      if (payment.status === "success") summary.successful_payments++;
      if (payment.status === "failed") summary.failed_payments++;
      if (payment.status === "pending") summary.pending_payments++;
    });

    // 4. Format response
    return {
      student_info: {
        student_id: studentInfo.student_id,
        name: studentInfo.name,
        admission_no: studentInfo.admission_no,
        class_name: studentInfo.class_name,
        section_name: studentInfo.section_name,
      },
      // ✅ School info (NEW)
      school_info: {
        school_name: schoolInfo.school_name,
        school_address: schoolInfo.address,
        school_phone: schoolInfo.phone,
        school_email: schoolInfo.email,
      },
      summary,
      payments: payments.map((p) => ({
        payment_id: p.payment_id,
        receipt_no: `RCP/${new Date(p.paid_on || p.created_at).getFullYear()}/${String(p.payment_id).padStart(6, "0")}`,
        fee_head_name: p.fee_head_name,
        academic_year: p.academic_year,
        amount: parseFloat(p.amount),
        fine_amount: parseFloat(p.fine_amount || 0),
        total_amount: parseFloat(p.amount) + parseFloat(p.fine_amount || 0),
        payment_mode: p.payment_mode,
        payment_gateway: p.payment_gateway,
        transaction_ref: p.transaction_ref,
        razorpay_payment_id: p.razorpay_payment_id,
        status: p.status,
        paid_on: p.paid_on,
        created_at: p.created_at,
        installment_no: p.installment_no,
      })),
    };
  } catch (error) {
    console.error("Get Payment History Service Error:", error);
    throw error;
  }
}

// Handle payment success from webhook
export async function handlePaymentSuccess(payload) {
  const connection = await db.getConnection();

  try {
    const payment_entity = payload.payment?.entity || payload.order?.entity;

    if (!payment_entity) {
      throw new Error("Invalid webhook payload");
    }

    const razorpay_order_id = payment_entity.order_id;
    const razorpay_payment_id = payment_entity.id;

    console.log("🔄 Processing payment success:", razorpay_payment_id);

    await connection.beginTransaction();

    // 1. Find payment in database
    const payment = await studentModel.getPaymentByOrderIdWebhook(
      connection,
      razorpay_order_id,
    );

    if (!payment) {
      console.log("⚠️ Payment not found for order:", razorpay_order_id);
      await connection.rollback();
      return;
    }

    // 2. Check if already processed
    if (payment.status === "success") {
      console.log("ℹ️ Payment already processed:", payment.payment_id);
      await connection.rollback();
      return;
    }

    // 3. Get installments
    let installmentIds = [];

    try {
      const remarksData = JSON.parse(payment.remarks || "{}");
      installmentIds = remarksData.installment_ids || [];
    } catch (e) {
      console.log("⚠️ Remarks parse failed, using fallback");
    }

    if (installmentIds.length === 0 && payment.student_fee_installment_id) {
      installmentIds = [payment.student_fee_installment_id];
    }

    if (installmentIds.length === 0) {
      throw new Error("No installments found");
    }

    const installments = await paymentModel.getPendingInstallments(
      connection,
      installmentIds,
    );

    if (installments.length === 0) {
      console.log("ℹ️ No pending installments found");
      await connection.rollback();
      return;
    }

    // 4. Get fee record
    const student_fee_id = installments[0].student_fee_id;
    const feeRecord = await paymentModel.getStudentFeeRecord(
      connection,
      student_fee_id,
      payment.student_id,
    );

    // 5. Update payment status
    await studentModel.updatePaymentSuccess(connection, {
      payment_id: payment.payment_id,
      razorpay_payment_id: razorpay_payment_id,
      razorpay_signature: "webhook_verified",
      transaction_ref: razorpay_payment_id,
    });

    // 6. Mark installments as paid
    await studentModel.markInstallmentsPaid(connection, installmentIds);

    // 7. Update student_fees summary
    const totalAmount = parseFloat(payment.amount);
    const newPaidAmount = parseFloat(feeRecord.paid_amount) + totalAmount;

    let newStatus = "pending";
    if (newPaidAmount >= parseFloat(feeRecord.assigned_amount)) {
      newStatus = "paid";
    } else if (newPaidAmount > 0) {
      newStatus = "partial";
    }

    await schoolAdminModel.updateStudentFeeSummary(
      connection,
      student_fee_id,
      newPaidAmount,
      newStatus,
    );

    await connection.commit();

    console.log(
      "✅ Payment processed successfully via webhook:",
      payment.payment_id,
    );

    // Optional: Send email/SMS notification
    // await sendPaymentSuccessNotification(payment);
  } catch (error) {
    await connection.rollback();
    console.error("❌ Webhook payment success error:", error);
    throw error;
  } finally {
    connection.release();
  }
}

// Handle payment failure from webhook
export async function handlePaymentFailed(payload) {
  const connection = await db.getConnection();

  try {
    const payment_entity = payload.payment?.entity;

    if (!payment_entity) {
      return;
    }

    const razorpay_order_id = payment_entity.order_id;
    const error_reason = payment_entity.error_description || "Payment failed";

    console.log("🔄 Processing payment failure:", razorpay_order_id);

    await connection.beginTransaction();

    // Update payment status to failed
    const query = `
      UPDATE payments 
      SET status = 'failed', 
          updated_at = NOW()
      WHERE razorpay_order_id = ?
    `;

    await connection.query(query, [razorpay_order_id]);

    await connection.commit();

    console.log("✅ Payment marked as failed:", razorpay_order_id);

    // Optional: Send failure notification
    // await sendPaymentFailureNotification(razorpay_order_id, error_reason);
  } catch (error) {
    await connection.rollback();
    console.error("❌ Webhook payment failed error:", error);
  } finally {
    connection.release();
  }
}

// Handle order.paid event (backup)
export async function handleOrderPaid(payload) {
  console.log("Order paid event received");
  await handlePaymentSuccess(payload);
}
