import db from "../../config/db.js";
import bcrypt from 'bcrypt';
import * as studentModel from './student.model.js';
import crypto from 'crypto';
import Razorpay from 'razorpay';
import * as schoolAdminModel from "../schooladmin/schooladmin.model.js"

// // Razorpay instance initialize
// const razorpay = new Razorpay({
//   key_id: process.env.RAZORPAY_KEY_ID,
//   key_secret: process.env.RAZORPAY_KEY_SECRET
// });

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

export async function getStudentAttendanceForStudentSideService(
  school_id,
  student_id
) {
  return await studentModel.getStudentAttendanceByStudentId(
    school_id,
    student_id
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
  const attachment = req.file
    ? req.file.path.replace(/\\/g, "/")
    : null;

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
  if (!school_id)  throw new Error("School ID missing");

  const rows = await studentModel.getStudentHomeworkSubjectWise(
    student_id,
    school_id,
  );

  return rows.map((hw) => ({
    subject_id:   hw.subject_id,
    subject_name: hw.subject_name,
    homework_id:  hw.homework_id,
    description:  hw.description,
    due_date:     hw.due_date,
    status:       hw.status,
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

// ─────────────────────────────────────────────────────────────────────────────
// HELPER: Razorpay signature verify karo
// ─────────────────────────────────────────────────────────────────────────────
function verifyRazorpaySignature(order_id, payment_id, signature) {
  const body = order_id + "|" + payment_id;
  const expectedSignature = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest("hex");
  return expectedSignature === signature;
}

// ─────────────────────────────────────────────────────────────────────────────
// ACADEMIC FEE - CREATE ORDER
// ─────────────────────────────────────────────────────────────────────────────
export async function createFeeOrder({ student_id, school_id, student_fee_installment_id, fine_amount }) {

  // 1. Installment fetch karo aur verify karo ki yeh is student ki hi hai
  const installment = await studentModel.getFeeInstallmentById(student_fee_installment_id);

  if (!installment) {
    throw new Error("Installment not found");
  }

  // Security: doosre student ki installment na pay kar sake
  if (installment.student_id !== student_id) {
    throw new Error("This installment does not belong to you");
  }

  // Already paid check
  if (installment.status === 'paid') {
    throw new Error("This installment is already paid");
  }

  // 2. Total amount calculate karo
  const baseAmount = parseFloat(installment.amount);
  const totalAmount = baseAmount + fine_amount;
  const amountInPaise = Math.round(totalAmount * 100); // Razorpay paise mein leta hai

  // 3. Razorpay order create karo
  const razorpayOrder = await razorpay.orders.create({
    amount: amountInPaise,
    currency: "INR",
    receipt: `fee_${student_fee_installment_id}_${Date.now()}`,
    notes: {
      student_id,
      school_id,
      student_fee_installment_id,
      type: 'academic_fee'
    }
  });

  // 4. Apne DB mein pending payment record banao
  const payment_id = await studentModel.createPendingFeePayment({
    school_id,
    student_id,
    fee_id: installment.fee_id,
    student_fee_installment_id,
    amount: baseAmount,
    fine_amount,
    razorpay_order_id: razorpayOrder.id,
    payment_gateway: 'razorpay'
  });

  // 5. Frontend ko return karo
  return {
    payment_id,                            // hamare DB ka payment_id - verify mein use hoga
    razorpay_order_id: razorpayOrder.id,   // Razorpay SDK ko dena hai
    amount: amountInPaise,
    currency: "INR",
    key_id: process.env.RAZORPAY_KEY_ID   // Frontend SDK initialize karne ke liye
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// ACADEMIC FEE - VERIFY PAYMENT
// ─────────────────────────────────────────────────────────────────────────────
export async function verifyFeePayment({
  student_id,
  school_id,
  razorpay_order_id,
  razorpay_payment_id,
  razorpay_signature,
  student_fee_installment_id,
  payment_id
}) {

  // 1. Signature verify karo - sabse pehle
  const isValid = verifyRazorpaySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature);
  if (!isValid) {
    // Signature galat - payment fail mark karo
    await studentModel.updatePaymentStatus(payment_id, 'failed', { razorpay_payment_id, razorpay_signature });
    throw new Error("Invalid payment signature");
  }

  // 2. Payment record verify karo
  const payment = await studentModel.getPaymentById(payment_id);
  if (!payment || payment.student_id !== student_id) {
    throw new Error("Payment record not found");
  }

  // 3. DB transaction mein saari updates karo
  await studentModel.completeFeePayment({
    payment_id,
    student_fee_installment_id,
    razorpay_payment_id,
    razorpay_signature,
    student_id,
    amount: payment.amount
  });

  return {
    payment_id,
    razorpay_payment_id,
    status: 'success',
    message: "Payment completed successfully"
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// TRANSPORT FEE - CREATE ORDER
// ─────────────────────────────────────────────────────────────────────────────
export async function createTransportOrder({ student_id, school_id, student_transport_installment_id, fine_amount }) {

  // 1. Transport installment fetch + verify
  const installment = await studentModel.getTransportInstallmentById(student_transport_installment_id);

  if (!installment) {
    throw new Error("Transport installment not found");
  }

  if (installment.student_id !== student_id) {
    throw new Error("This installment does not belong to you");
  }

  if (installment.status === 'paid') {
    throw new Error("This installment is already paid");
  }

  // 2. Amount calculate
  const baseAmount = parseFloat(installment.amount);
  const totalAmount = baseAmount + fine_amount;
  const amountInPaise = Math.round(totalAmount * 100);

  // 3. Razorpay order
  const razorpayOrder = await razorpay.orders.create({
    amount: amountInPaise,
    currency: "INR",
    receipt: `transport_${student_transport_installment_id}_${Date.now()}`,
    notes: {
      student_id,
      school_id,
      student_transport_installment_id,
      type: 'transport_fee'
    }
  });

  // 4. Pending payment DB mein
  const payment_id = await studentModel.createPendingTransportPayment({
    school_id,
    student_id,
    transport_fee_id: installment.transport_fee_id,
    student_transport_installment_id,
    amount: baseAmount,
    fine_amount,
    razorpay_order_id: razorpayOrder.id,
    payment_gateway: 'razorpay'
  });

  return {
    payment_id,
    razorpay_order_id: razorpayOrder.id,
    amount: amountInPaise,
    currency: "INR",
    key_id: process.env.RAZORPAY_KEY_ID
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// TRANSPORT FEE - VERIFY PAYMENT
// ─────────────────────────────────────────────────────────────────────────────
export async function verifyTransportPayment({
  student_id,
  school_id,
  razorpay_order_id,
  razorpay_payment_id,
  razorpay_signature,
  student_transport_installment_id,
  payment_id
}) {

  // 1. Signature verify
  const isValid = verifyRazorpaySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature);
  if (!isValid) {
    await studentModel.updatePaymentStatus(payment_id, 'failed', { razorpay_payment_id, razorpay_signature });
    throw new Error("Invalid payment signature");
  }

  // 2. Payment record check
  const payment = await studentModel.getPaymentById(payment_id);
  if (!payment || payment.student_id !== student_id) {
    throw new Error("Payment record not found");
  }

  // 3. DB update
  await studentModel.completeTransportPayment({
    payment_id,
    student_transport_installment_id,
    razorpay_payment_id,
    razorpay_signature,
    student_id,
    amount: payment.amount
  });

  return {
    payment_id,
    razorpay_payment_id,
    status: 'success',
    message: "Transport payment completed successfully"
  };
}
