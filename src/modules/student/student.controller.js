import * as studentService from "./student.service.js";
import * as schoolAdminService from "../schooladmin/schooladmin.service.js";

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

    const clientErrors = [
      "Homework ID required",
      "Homework not assigned to this student",
      "Submission not allowed for this homework",
      "Only PDF files allowed for submission_pdf",
      "Only image files allowed for submission_photos",
    ];

    if (clientErrors.includes(err.message)) {
      return res.status(400).json({ success: false, message: err.message });
    }

    if (err.message === "Homework already submitted") {
      return res.status(409).json({ success: false, message: err.message });
    }

    return res.status(500).json({ success: false, message: "Internal server error" });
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
    return res.status(500).json({ success: false, message: "Internal server error" });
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


// ─────────────────────────────────────────────────────────────────────────────
// CREATE ORDER — Normal + Transport dono handle karta hai
// Body: { student_fee_installment_id } ya { student_transport_installment_id }
// ─────────────────────────────────────────────────────────────────────────────
export async function createFeeOrder(req, res) {
  try {
    const { student_id, school_id } = req.user;
 
    const {
      student_fee_installment_id,
      student_transport_installment_id,
      fine_amount = 0
    } = req.body;
 
    // Validation: dono nahi, ek chahiye
    if (!student_fee_installment_id && !student_transport_installment_id) {
      return res.status(400).json({
        success: false,
        message: "student_fee_installment_id ya student_transport_installment_id required hai"
      });
    }
 
    if (student_fee_installment_id && student_transport_installment_id) {
      return res.status(400).json({
        success: false,
        message: "Ek time mein sirf ek installment pay karo"
      });
    }
 
    if (!student_id) {
      return res.status(403).json({
        success: false,
        message: "Only students can make fee payments"
      });
    }
 
    const result = await studentService.createFeeOrder({
      student_id,
      school_id,
      student_fee_installment_id:       student_fee_installment_id       || null,
      student_transport_installment_id: student_transport_installment_id || null,
      fine_amount: parseFloat(fine_amount) || 0
    });
 
    return res.status(200).json({
      success: true,
      message: "Order created successfully",
      data: result
      /*
        data: {
          payment_id,            -- hamara DB record (pending)
          razorpay_order_id,     -- frontend Razorpay SDK ko dena hai
          amount,                -- paise mein (rupees * 100)
          currency: "INR",
          key_id,                -- Razorpay public key
          type: "academic" | "transport"
        }
      */
    });
 
  } catch (error) {
    console.error("createFeeOrder Error:", error.message);
 
    const statusMap = {
      "Installment not found": 404,
      "Transport installment not found": 404,
      "This installment does not belong to you": 403,
      "This installment is already paid": 400,
    };
 
    return res.status(statusMap[error.message] || 500).json({
      success: false,
      message: error.message || "Internal server error"
    });
  }
}
 
// ─────────────────────────────────────────────────────────────────────────────
// VERIFY PAYMENT — Normal + Transport dono handle karta hai
// payment_id se DB check karke type decide hoga automatically
// ─────────────────────────────────────────────────────────────────────────────
export async function verifyFeePayment(req, res) {
  try {
    const { student_id, school_id } = req.user;
 
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      student_fee_installment_id,
      student_transport_installment_id,
      payment_id
    } = req.body;
 
    // Razorpay fields required
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: "razorpay_order_id, razorpay_payment_id aur razorpay_signature required hain"
      });
    }
 
    if (!payment_id) {
      return res.status(400).json({
        success: false,
        message: "payment_id required hai"
      });
    }
 
    const result = await studentService.verifyFeePayment({
      student_id,
      school_id,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      student_fee_installment_id:       student_fee_installment_id       || null,
      student_transport_installment_id: student_transport_installment_id || null,
      payment_id
    });
 
    return res.status(200).json({
      success: true,
      message: "Payment verified successfully",
      data: result
    });
 
  } catch (error) {
    console.error("verifyFeePayment Error:", error.message);
 
    if (error.message === "Invalid payment signature") {
      return res.status(400).json({ success: false, message: error.message });
    }
    if (error.message.includes("not found")) {
      return res.status(404).json({ success: false, message: error.message });
    }
 
    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// TRANSPORT FEE - CREATE ORDER
// ─────────────────────────────────────────────────────────────────────────────
export async function createTransportOrder(req, res) {
  try {
    const { student_id, school_id } = req.user;
    const { student_transport_installment_id, fine_amount = 0 } = req.body;

    if (!student_transport_installment_id) {
      return res.status(400).json({
        success: false,
        message: "student_transport_installment_id is required"
      });
    }

    if (!student_id) {
      return res.status(403).json({
        success: false,
        message: "Only students can make transport fee payments"
      });
    }

    const result = await studentService.createTransportOrder({
      student_id,
      school_id,
      student_transport_installment_id,
      fine_amount: parseFloat(fine_amount) || 0
    });

    return res.status(200).json({
      success: true,
      message: "Transport order created successfully",
      data: result
    });

  } catch (error) {
    console.error("createTransportOrder Error:", error.message);

    if (error.message.includes("not found") || error.message.includes("not belong")) {
      return res.status(404).json({ success: false, message: error.message });
    }
    if (error.message.includes("already paid")) {
      return res.status(400).json({ success: false, message: error.message });
    }

    return res.status(500).json({ success: false, message: "Internal server error" });
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// TRANSPORT FEE - VERIFY PAYMENT
// ─────────────────────────────────────────────────────────────────────────────
export async function verifyTransportPayment(req, res) {
  try {
    const { student_id, school_id } = req.user;
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      student_transport_installment_id,
      payment_id
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: "razorpay_order_id, razorpay_payment_id aur razorpay_signature required hain"
      });
    }
    if (!student_transport_installment_id || !payment_id) {
      return res.status(400).json({
        success: false,
        message: "student_transport_installment_id aur payment_id required hain"
      });
    }

    const result = await studentService.verifyTransportPayment({
      student_id,
      school_id,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      student_transport_installment_id,
      payment_id
    });

    return res.status(200).json({
      success: true,
      message: "Transport payment verified successfully",
      data: result
    });

  } catch (error) {
    console.error("verifyTransportPayment Error:", error.message);

    if (error.message === "Invalid payment signature") {
      return res.status(400).json({ success: false, message: error.message });
    }

    return res.status(500).json({ success: false, message: "Internal server error" });
  }
}