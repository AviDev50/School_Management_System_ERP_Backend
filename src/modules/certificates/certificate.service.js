// modules/certificates/certificate.service.js

import * as certificateModel from "./certificate.model.js";
import dayjs from "dayjs";

// ==================== TEMPLATE SERVICES ====================

export async function createTemplateService(school_id, created_by, body) {
  const {
    template_name,
    certificate_type,
    template_body,
    header_text,
    footer_text,
    signature_label,
    page_size
  } = body;

  if (!template_name || !certificate_type || !template_body) {
    throw new Error("template_name, certificate_type aur template_body required hain");
  }

  const result = await certificateModel.createTemplate({
    school_id,
    template_name,
    certificate_type,
    template_body,
    header_text: header_text || null,
    footer_text: footer_text || null,
    signature_label: signature_label || null,
    page_size: page_size || "A4",
    created_by
  });

  return { certificate_template_id: result.insertId };
}

export async function getAllTemplatesService(school_id) {
  const templates = await certificateModel.getAllTemplates(school_id);
  return templates;
}

export async function getTemplateByIdService(certificate_template_id, school_id) {
  const template = await certificateModel.getTemplateById(certificate_template_id, school_id);

  if (!template) {
    throw new Error("Template nahi mila");
  }

  return template;
}

export async function updateTemplateService(certificate_template_id, school_id, body) {
  const {
    template_name,
    certificate_type,
    template_body,
    header_text,
    footer_text,
    signature_label,
    page_size,
    is_active
  } = body;

  if (!template_name || !certificate_type || !template_body) {
    throw new Error("template_name, certificate_type aur template_body required hain");
  }

  // Check template exists
  const existing = await certificateModel.getTemplateById(certificate_template_id, school_id);
  if (!existing) {
    throw new Error("Template nahi mila");
  }

  const result = await certificateModel.updateTemplate(
    certificate_template_id,
    school_id,
    {
      template_name,
      certificate_type,
      template_body,
      header_text: header_text || null,
      footer_text: footer_text || null,
      signature_label: signature_label || null,
      page_size: page_size || "A4",
      is_active: is_active !== undefined ? is_active : existing.is_active
    }
  );

  if (result.affectedRows === 0) {
    throw new Error("Template update nahi hua");
  }

  return { message: "Template update ho gaya" };
}

export async function softDeleteTemplateService(certificate_template_id, school_id) {
  const existing = await certificateModel.getTemplateById(certificate_template_id, school_id);
  if (!existing) {
    throw new Error("Template nahi mila");
  }

  const result = await certificateModel.softDeleteTemplate(certificate_template_id, school_id);

  if (result.affectedRows === 0) {
    throw new Error("Template delete nahi hua");
  }

  return { message: "Template delete ho gaya" };
}

// ==================== CERTIFICATE NUMBER GENERATOR ====================

async function generateCertificateNo(school_id, school_code, certificate_type) {
  const lastCert = await certificateModel.getLastCertificateNo(school_id);

  // Type se short code banao - pehle 2-3 letters uppercase
  // e.g. "Transfer Certificate" → "TC", "Character Certificate" → "CC"
  const typeCode = certificate_type
    .split(" ")
    .map(word => word[0].toUpperCase())
    .join("");

  // Current academic year
  const now = dayjs();
  const year = now.month() >= 3
    ? `${now.year()}-${String(now.year() + 1).slice(-2)}`
    : `${now.year() - 1}-${String(now.year()).slice(-2)}`;

  let nextSeq = 1;

  if (lastCert) {
    // Last certificate no se sequence nikaalo
    // Format: SCHOOLCODE/TYPECODE/YEAR/SEQ
    const parts = lastCert.certificate_no.split("/");
    const lastSeq = parseInt(parts[parts.length - 1]);
    if (!isNaN(lastSeq)) {
      nextSeq = lastSeq + 1;
    }
  }

  const seqFormatted = String(nextSeq).padStart(3, "0");
  return `${school_code}/${typeCode}/${year}/${seqFormatted}`;
}

// ==================== PLACEHOLDER REPLACER ====================

function replacePlaceholders(template_body, studentData, issuedDate, certificateNo) {
  const formatDate = (date) => {
    if (!date) return "";
    return dayjs(date).format("DD/MM/YYYY");
  };

  const placeholders = {
    "{{student_name}}": studentData.student_name || "",
    "{{admission_no}}": studentData.admission_no || "",
    "{{roll_no}}": studentData.roll_no || "",
    "{{class_name}}": studentData.class_name || "",
    "{{section_name}}": studentData.section_name || "",
    "{{father_name}}": studentData.father_name || "",
    "{{mother_name}}": studentData.mother_name || "",
    "{{dob}}": formatDate(studentData.dob),
    "{{gender}}": studentData.gender || "",
    "{{blood_group}}": studentData.blood_group || "",
    "{{school_name}}": studentData.school_name || "",
    "{{academic_year}}": studentData.academic_year || "",
    "{{address}}": studentData.address || "",
    "{{city}}": studentData.city || "",
    "{{state}}": studentData.state || "",
    "{{issue_date}}": formatDate(issuedDate),
    "{{certificate_no}}": certificateNo || ""
  };

  let body = template_body;
  for (const [key, value] of Object.entries(placeholders)) {
    body = body.replaceAll(key, value);
  }

  return body;
}

// ==================== STUDENT CERTIFICATE SERVICES ====================

export async function generateCertificateService(school_id, generated_by, body) {
  const { student_id, certificate_template_id, issued_date, remarks } = body;

  if (!student_id || !certificate_template_id || !issued_date) {
    throw new Error("student_id, certificate_template_id aur issued_date required hain");
  }

  // Template check
  const template = await certificateModel.getTemplateById(certificate_template_id, school_id);
  if (!template) {
    throw new Error("Template nahi mila");
  }

  if (!template.is_active) {
    throw new Error("Ye template active nahi hai");
  }

  // Student data fetch
  const studentData = await certificateModel.getStudentDataForCertificate(student_id, school_id);
  if (!studentData) {
    throw new Error("Student nahi mila");
  }

  // Certificate number generate
  const certificate_no = await generateCertificateNo(
    school_id,
    studentData.school_code,
    template.certificate_type
  );

  // Certificate save
  const result = await certificateModel.createStudentCertificate({
    school_id,
    student_id,
    certificate_template_id,
    certificate_no,
    issued_date,
    generated_by,
    remarks: remarks || null
  });

  return {
    student_certificate_id: result.insertId,
    certificate_no
  };
}

export async function getStudentCertificatesService(student_id, school_id) {
  const certificates = await certificateModel.getStudentCertificates(student_id, school_id);
  return certificates;
}

export async function getCertificatePreviewService(student_certificate_id, school_id) {
  // Certificate fetch with template
  const certificate = await certificateModel.getStudentCertificateById(
    student_certificate_id,
    school_id
  );

  if (!certificate) {
    throw new Error("Certificate nahi mila");
  }

  // Student data fetch
  const studentData = await certificateModel.getStudentDataForCertificate(
    certificate.student_id,
    school_id
  );

  if (!studentData) {
    throw new Error("Student data nahi mila");
  }

  // Placeholders replace karo
  const filledBody = replacePlaceholders(
    certificate.template_body,
    studentData,
    certificate.issued_date,
    certificate.certificate_no
  );

  return {
    student_certificate_id: certificate.student_certificate_id,
    certificate_no: certificate.certificate_no,
    issued_date: certificate.issued_date,
    template_name: certificate.template_name,
    certificate_type: certificate.certificate_type,
    header_text: certificate.header_text,
    footer_text: certificate.footer_text,
    signature_label: certificate.signature_label,
    page_size: certificate.page_size,
    generated_by_name: certificate.generated_by_name,
    filled_body: filledBody,   // frontend isko render karega print ke liye
    student: studentData
  };
}