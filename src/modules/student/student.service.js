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

  if (!homework_id) throw new Error("Homework ID required");

  // homework exist karta hai aur allow_submission check
  const homework = await studentModel.getHomeworkById(homework_id, school_id);
  if (!homework) throw new Error("Homework not assigned to this student");

  // allow_submission = 0 hai toh submit nahi kar sakte
  if (!homework.allow_submission) {
    throw new Error("Submission not allowed for this homework");
  }

  const mapping = await studentModel.getHomeworkStudent(
    homework_id,
    student_id,
    school_id,
  );

  if (!mapping) throw new Error("Homework not assigned to this student");

  if (mapping.status === "submitted" || mapping.status === "checked") {
    throw new Error("Homework already submitted");
  }

  // Files
  const files      = req.files || {};
  const pdfFiles   = files["submission_pdf"]    || [];
  const photoFiles = files["submission_photos"] || [];

  // MIME double-check
  for (const f of pdfFiles) {
    if (f.mimetype !== "application/pdf") {
      throw new Error("Only PDF files allowed for submission_pdf");
    }
  }
  for (const f of photoFiles) {
    if (!["image/jpeg", "image/jpg", "image/png"].includes(f.mimetype)) {
      throw new Error("Only image files allowed for submission_photos");
    }
  }

  const submissionPdf =
    pdfFiles.length > 0 ? pdfFiles[0].path.replace(/\\/g, "/") : null;

  const submissionPhotos =
    photoFiles.length > 0
      ? photoFiles.map((f) => f.path.replace(/\\/g, "/")).join(",")
      : null;

  const remarks = req.body.remarks ? req.body.remarks.trim() : null;

  // Late check
  const today     = new Date().toISOString().split("T")[0];
  const newStatus = today > homework.due_date ? "late" : "submitted";

  await studentModel.submitHomework({
    homework_id,
    student_id,
    submission_pdf:    submissionPdf,
    submission_photos: submissionPhotos,
    remarks,
    status:            newStatus,
  });

  return {
    homework_id,
    status: newStatus,
  };
}

export async function getStudentHomeworkSubjectWiseService({
  student_id,
  school_id,
  baseUrl,
}) {
  const rows = await studentModel.getStudentHomeworkSubjectWise(
    student_id,
    school_id,
  );

  return rows.map((hw) => ({
    subject_id:       hw.subject_id,
    subject_name:     hw.subject_name,
    homework_id:      hw.homework_id,
    description:      hw.description,
    due_date:         hw.due_date,
    allow_submission: hw.allow_submission,

    // Submission fields — sirf allow_submission = 1 pe meaningful
    status:       hw.allow_submission ? hw.status       : null,
    submitted_at: hw.allow_submission ? hw.submitted_at : null,
    remarks:      hw.allow_submission ? hw.remarks      : null,

    attachment: hw.attachment
      ? { type: "pdf", url: `${baseUrl}/${hw.attachment}` }
      : null,

    attachment_photos: hw.attachment_photos
      ? hw.attachment_photos
          .split(",")
          .map((p) => ({ type: "image", url: `${baseUrl}/${p}` }))
      : [],

    submitted_file: hw.allow_submission && hw.submission_file
      ? { type: "pdf", url: `${baseUrl}/${hw.submission_file}` }
      : null,

    submitted_photos: hw.allow_submission && hw.submission_photos
      ? hw.submission_photos
          .split(",")
          .map((p) => ({ type: "image", url: `${baseUrl}/${p}` }))
      : [],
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
// CREATE ORDER — Normal Fee + Transport Fee dono handle karta hai
// Body mein ya toh student_fee_installment_id aayega ya student_transport_installment_id
// ─────────────────────────────────────────────────────────────────────────────
export async function createFeeOrder({
  student_id,
  school_id,
  student_fee_installment_id,        // normal fee ke liye
  student_transport_installment_id,  // transport fee ke liye
  fine_amount = 0
}) {
 
  const isTransport = !!student_transport_installment_id;
  const isNormal    = !!student_fee_installment_id;
 
  if (!isNormal && !isTransport) {
    throw new Error("student_fee_installment_id ya student_transport_installment_id required hai");
  }
 
  let baseAmount, amountInPaise, razorpayOrder, payment_id;
 
  // ─── NORMAL FEE FLOW ────────────────────────────────────────────────────────
  if (isNormal) {
 
    // 1. Installment fetch + verify
    const installment = await studentModel.getFeeInstallmentById(student_fee_installment_id);
    if (!installment) throw new Error("Installment not found");
    if (installment.student_id !== student_id) throw new Error("This installment does not belong to you");
    if (installment.status === 'paid') throw new Error("This installment is already paid");
 
    baseAmount    = parseFloat(installment.amount);
    amountInPaise = Math.round((baseAmount + fine_amount) * 100);
 
    // 2. Razorpay order
    razorpayOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: `fee_${student_fee_installment_id}_${Date.now()}`,
      notes: { student_id, school_id, student_fee_installment_id, type: 'academic_fee' }
    });
 
    // 3. DB mein pending payment
    // sirf fee_id + student_fee_installment_id — transport columns NULL rahenge
    payment_id = await studentModel.createPendingFeePayment({
      school_id,
      student_id,
      fee_id: installment.fee_id,
      student_fee_installment_id,
      amount: baseAmount,
      fine_amount,
      razorpay_order_id: razorpayOrder.id,
      payment_gateway: 'razorpay'
    });
  }
 
  // ─── TRANSPORT FEE FLOW ─────────────────────────────────────────────────────
  else {
 
    // 1. Transport installment fetch + verify
    const installment = await studentModel.getTransportInstallmentById(student_transport_installment_id);
    if (!installment) throw new Error("Transport installment not found");
    if (installment.student_id !== student_id) throw new Error("This installment does not belong to you");
    if (installment.status === 'paid') throw new Error("This installment is already paid");
 
    baseAmount    = parseFloat(installment.amount);
    amountInPaise = Math.round((baseAmount + 0) * 100); // transport pe fine nahi
 
    // 2. Razorpay order
    razorpayOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: `transport_${student_transport_installment_id}_${Date.now()}`,
      notes: { student_id, school_id, student_transport_installment_id, type: 'transport_fee' }
    });
 
    // 3. DB mein pending payment
    // sirf transport_fee_id + student_transport_installment_id — fee columns NULL rahenge
    payment_id = await studentModel.createPendingTransportPayment({
      school_id,
      student_id,
      transport_fee_id: installment.transport_fee_id,
      student_transport_installment_id,
      amount: baseAmount,
      fine_amount: 0,
      razorpay_order_id: razorpayOrder.id,
      payment_gateway: 'razorpay'
    });
  }
 
  return {
    payment_id,
    razorpay_order_id: razorpayOrder.id,
    amount: amountInPaise,
    currency: "INR",
    key_id: process.env.RAZORPAY_KEY_ID,
    type: isTransport ? 'transport' : 'academic'
  };
}
 
// ─────────────────────────────────────────────────────────────────────────────
// VERIFY PAYMENT — Normal Fee + Transport Fee dono handle karta hai
// payment_id se DB check karenge ki kaunsa type hai
// ─────────────────────────────────────────────────────────────────────────────
export async function verifyFeePayment({
  student_id,
  school_id,
  razorpay_order_id,
  razorpay_payment_id,
  razorpay_signature,
  student_fee_installment_id,
  student_transport_installment_id,
  payment_id
}) {
 
  // 1. Signature verify — sabse pehle
  const isValid = verifyRazorpaySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature);
  if (!isValid) {
    await studentModel.updatePaymentStatus(payment_id, 'failed', { razorpay_payment_id, razorpay_signature });
    throw new Error("Invalid payment signature");
  }
 
  // 2. Payment record fetch karo
  const payment = await studentModel.getPaymentById(payment_id);
  if (!payment || payment.student_id !== student_id) {
    throw new Error("Payment record not found");
  }
 
  // 3. Type decide karo — payment record se check karo
  const isTransport = !!payment.transport_fee_id; // agar transport_fee_id filled hai toh transport
 
  if (isTransport) {
    // Transport payment complete karo
    await studentModel.completeTransportPayment({
      payment_id,
      student_transport_installment_id,
      razorpay_payment_id,
      razorpay_signature,
      student_id,
      amount: payment.amount
    });
  } else {
    // Normal fee payment complete karo
    await studentModel.completeFeePayment({
      payment_id,
      student_fee_installment_id,
      razorpay_payment_id,
      razorpay_signature,
      student_id,
      amount: payment.amount
    });
  }
 
  return {
    payment_id,
    razorpay_payment_id,
    status: 'success',
    type: isTransport ? 'transport' : 'academic',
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
