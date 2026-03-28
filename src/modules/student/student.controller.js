import * as studentService from "./student.service.js";
import * as schoolAdminService from "../schooladmin/schooladmin.service.js";
import crypto from "crypto";

//used service of schooladmin here
export async function getStudentDetailsByIdStudentSide(req, res) {
  try {
    const { student_id, school_id } = req.user;

    const result = await schoolAdminService.getStudentByIdService(
      student_id,
      school_id,
      req,
    );

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Student details fetched successfully",
      data: result,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

export async function getStudentAttendanceForStudentSide(req, res) {
  try {
    const { school_id, role, student_id } = req.user;

    // Extra safety
    if (role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Only students can access this.",
      });
    }

    const result =
      await studentService.getStudentAttendanceForStudentSideService(
        school_id,
        student_id,
      );

    res.json({
      success: true,
      message: "Attendance fetched successfully",
      data: result,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

///////////////homework/////////////////////////////////////////////////////////////////

export async function submitHomework(req, res) {
  try {
    const result = await studentService.submitHomework(req);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    console.error("submitHomework error:", err.message);

    if (
      err.message === "Homework ID required" ||
      err.message === "Homework not assigned to this student" ||
      err.message === "Only PDF files are allowed"
    ) {
      return res.status(400).json({ success: false, message: err.message });
    }

    if (err.message === "Homework already submitted") {
      return res.status(409).json({ success: false, message: err.message });
    }

    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
}

export async function getStudentHomeworkSubjectWise(req, res) {
  try {
    const { student_id, school_id } = req.user;
    const baseUrl = `${req.protocol}://${req.get("host")}`;

    const data = await studentService.getStudentHomeworkSubjectWiseService({
      student_id,
      school_id,
      baseUrl,
    });

    return res.json({ success: true, data });
  } catch (err) {
    console.error("getStudentHomeworkSubjectWise error:", err.message);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
}

///////////////////////////student side fee payment/////////////////////////////
export async function getStudentFeesStudentSide(req, res) {
  try {
    const school_id = req.user.school_id;
    let student_id;
    const { academic_year } = req.query;

    // Auto-detect based on role
    if (req.user.role === "student") {
      // Student apni hi fees dekh sakta
      student_id = req.user.student_id;

      if (!student_id) {
        return res.status(403).json({
          success: false,
          message: "Student ID not found in session",
        });
      }
    } else {
      // Accountant/Admin query param se le sakta
      student_id = req.query.student_id;

      if (!student_id) {
        return res.status(400).json({
          success: false,
          message: "student_id is required",
        });
      }
    }

    const result = await schoolAdminService.getStudentFeesService(
      student_id,
      academic_year,
      school_id,
    );

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Get Student Fees Error:", error.message);

    if (error.message === "Student not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to fetch fees",
    });
  }
}

export async function initiatePayment(req, res) {
  // ✅ Add at very first line
  console.log("🔍 Controller called");
  console.log("🔍 req.body:", req.body);
  console.log("🔍 req.body type:", typeof req.body);
  try {
    const { student_id, installment_ids, academic_year } = req.body;
    const school_id = req.user.school_id; // From JWT

    // Validation
    if (
      !student_id ||
      !installment_ids ||
      !Array.isArray(installment_ids) ||
      installment_ids.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "student_id and installment_ids (array) are required",
      });
    }

    // Student can only pay for themselves
    if (
      req.user.role === "student" &&
      parseInt(student_id) !== req.user.student_id
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only pay for your own fees",
      });
    }

    const result = await studentService.initiatePaymentService({
      school_id,
      student_id,
      installment_ids,
      academic_year,
      user_id: req.user.user_id,
    });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Initiate Payment Error:", error.message);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to initiate payment",
    });
  }
}

export async function verifyPayment(req, res) {
  console.log("=== DEBUG ===");
  console.log("Body:", req.body);
  console.log("Body type:", typeof req.body);
  console.log("Body JSON:", JSON.stringify(req.body));
  console.log("=== END ===");
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      req.body;

    const school_id = req.user.school_id;
    const student_id =
      req.user.role === "student" ? req.user.student_id : req.body.student_id;

    // Validation
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message:
          "razorpay_order_id, razorpay_payment_id, and razorpay_signature are required",
      });
    }

    const result = await studentService.verifyPaymentService({
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      school_id,
      student_id,
    });

    return res.status(200).json({
      success: true,
      message: "Payment verified and recorded successfully",
      data: result,
    });
  } catch (error) {
    console.error("Verify Payment Error:", error.message);

    return res.status(400).json({
      success: false,
      message: error.message || "Payment verification failed",
    });
  }
}

export async function getPaymentHistory(req, res) {
  try {
    const school_id = req.user.school_id;
    const student_id = req.user.student_id; // Student apni hi history dekh sakta
    const { academic_year, limit, status } = req.query;

    // Validation
    if (!student_id) {
      return res.status(403).json({
        success: false,
        message: "Student ID not found in session",
      });
    }

    const result = await studentService.getPaymentHistoryService({
      school_id,
      student_id,
      academic_year,
      limit: limit ? parseInt(limit) : 20,
      status,
    });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Get Payment History Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch payment history",
    });
  }
}

export async function handleWebhook(req, res) {
  try {
    // 1. Verify webhook signature
    const webhookSignature = req.headers["x-razorpay-signature"];
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

    if (!webhookSignature) {
      console.log("Missing webhook signature");
      return res.status(400).json({
        success: false,
        message: "Missing webhook signature",
      });
    }

    // 2. Verify signature
    const expectedSignature = crypto
      .createHmac("sha256", webhookSecret)
      .update(JSON.stringify(req.body))
      .digest("hex");

    if (expectedSignature !== webhookSignature) {
      console.error("Invalid webhook signature");
      return res.status(400).json({
        success: false,
        message: "Invalid webhook signature",
      });
    }

    // 3. Process webhook event
    const event = req.body.event;
    const payload = req.body.payload;

    console.log("✅ Webhook Event:", event);
    console.log("📦 Webhook Payload:", JSON.stringify(payload, null, 2));

    // 4. Handle different events
    switch (event) {
      case "payment.authorized":
      case "payment.captured":
        await studentService.handlePaymentSuccess(payload);
        break;

      case "payment.failed":
        await studentService.handlePaymentFailed(payload);
        break;

      case "order.paid":
        await studentService.handleOrderPaid(payload);
        break;

      default:
        console.log("ℹ️ Unhandled webhook event:", event);
    }

    // 5. Always return 200 to Razorpay (acknowledge receipt)
    return res.status(200).json({
      success: true,
      message: "Webhook processed",
    });
  } catch (error) {
    console.error("❌ Webhook Error:", error.message);

    // Still return 200 to avoid Razorpay retries
    return res.status(200).json({
      success: false,
      message: "Webhook processing error",
    });
  }
}
