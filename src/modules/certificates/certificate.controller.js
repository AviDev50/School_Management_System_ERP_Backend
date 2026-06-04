// modules/certificates/certificate.controller.js

import * as certificateService from "./certificate.service.js";

// ==================== TEMPLATE CONTROLLERS ====================

export async function createTemplate(req, res) {
  try {
    const school_id = req.user.school_id;
    const created_by = req.user.user_id;

    const result = await certificateService.createTemplateService(
      school_id,
      created_by,
      req.body,
    );

    return res.status(201).json({
      success: true,
      message: "Template created successfully",
      data: result,
    });
  } catch (error) {
    console.error("createTemplate Error:", error.message);

    if (
      error.message.includes("required") ||
      error.message.includes("not found")
    ) {
      return res.status(400).json({ success: false, message: error.message });
    }

    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
}

export async function getAllTemplates(req, res) {
  try {
    const school_id = req.user.school_id;

    const templates =
      await certificateService.getAllTemplatesService(school_id);

    return res.status(200).json({
      success: true,
      message: "Templates fetched successfully",
      data: templates,
    });
  } catch (error) {
    console.error("getAllTemplates Error:", error.message);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
}

export async function getTemplateById(req, res) {
  try {
    const school_id = req.user.school_id;
    const { id } = req.params;

    const template = await certificateService.getTemplateByIdService(
      id,
      school_id,
    );

    return res.status(200).json({
      success: true,
      message: "Template fetched successfully",
      data: template,
    });
  } catch (error) {
    console.error("getTemplateById Error:", error.message);

    if (error.message === "Template not found") {
      return res.status(404).json({ success: false, message: error.message });
    }

    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
}

export async function updateTemplate(req, res) {
  try {
    const school_id = req.user.school_id;
    const { id } = req.params;

    const result = await certificateService.updateTemplateService(
      id,
      school_id,
      req.body,
    );

    return res.status(200).json({
      success: true,
      message: result.message,
      data: null,
    });
  } catch (error) {
    console.error("updateTemplate Error:", error.message);

    if (error.message === "Template not found") {
      return res.status(404).json({ success: false, message: error.message });
    }

    if (error.message.includes("required")) {
      return res.status(400).json({ success: false, message: error.message });
    }

    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
}

export async function deleteTemplate(req, res) {
  try {
    const school_id = req.user.school_id;
    const { id } = req.params;

    const result = await certificateService.softDeleteTemplateService(
      id,
      school_id,
    );

    return res.status(200).json({
      success: true,
      message: result.message,
      data: null,
    });
  } catch (error) {
    console.error("deleteTemplate Error:", error.message);

    if (error.message === "Template not found") {
      return res.status(404).json({ success: false, message: error.message });
    }

    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
}

// ==================== STUDENT CERTIFICATE CONTROLLERS ====================

export async function generateCertificate(req, res) {
  try {
    const school_id = req.user.school_id;
    const generated_by = req.user.user_id;

    const result = await certificateService.generateCertificateService(
      school_id,
      generated_by,
      req.body,
    );

    return res.status(201).json({
      success: true,
      message: "Certificate generated successfully",
      data: result,
    });
  } catch (error) {
    console.error("generateCertificate Error:", error.message);

    if (
      error.message.includes("required") ||
      error.message.includes("not active") ||
      error.message.includes("not found")
    ) {
      return res.status(400).json({ success: false, message: error.message });
    }

    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
}

export async function getStudentCertificates(req, res) {
  try {
    const school_id = req.user.school_id;
    const { studentId } = req.params;

    // Student can only view their own certificates
    if (req.user.role === "student") {
      if (req.user.student_id !== parseInt(studentId)) {
        return res.status(403).json({
          success: false,
          message: "You can only view your own certificates",
        });
      }
    }

    const certificates = await certificateService.getStudentCertificatesService(
      studentId,
      school_id,
    );

    return res.status(200).json({
      success: true,
      message: "Certificates fetched successfully",
      data: certificates,
    });
  } catch (error) {
    console.error("getStudentCertificates Error:", error.message);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
}

export async function getCertificatePreview(req, res) {
  try {
    const school_id = req.user.school_id;
    const { id } = req.params;

    const preview = await certificateService.getCertificatePreviewService(
      id,
      school_id,
    );

    return res.status(200).json({
      success: true,
      message: "Certificate preview ready",
      data: preview,
    });
  } catch (error) {
    console.error("getCertificatePreview Error:", error.message);

    if (error.message.includes("not found")) {
      return res.status(404).json({ success: false, message: error.message });
    }

    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
}
