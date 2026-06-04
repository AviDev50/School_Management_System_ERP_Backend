// modules/certificates/certificate.model.js

import db from "../../config/db.js";

// ==================== TEMPLATE QUERIES ====================

export async function createTemplate(templateData, connection = null) {
  const conn = connection || (await db.getConnection());
  try {
    const {
      school_id,
      template_name,
      certificate_type,
      template_body,
      header_text,
      footer_text,
      signature_label,
      page_size,
      created_by,
    } = templateData;

    const [result] = await conn.query(
      `INSERT INTO certificate_templates 
        (school_id, template_name, certificate_type, template_body, 
         header_text, footer_text, signature_label, page_size, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        school_id,
        template_name,
        certificate_type,
        template_body,
        header_text,
        footer_text,
        signature_label,
        page_size,
        created_by,
      ],
    );
    return result;
  } finally {
    if (!connection) conn.release();
  }
}

export async function getAllTemplates(school_id, connection = null) {
  const conn = connection || (await db.getConnection());
  try {
    const [rows] = await conn.query(
      `SELECT 
        ct.certificate_template_id,
        ct.school_id,
        ct.template_name,
        ct.certificate_type,
        ct.template_body,
        ct.header_text,
        ct.footer_text,
        ct.signature_label,
        ct.page_size,
        ct.is_active,
        ct.created_at,
        ct.updated_at,
        u.name AS created_by_name
       FROM certificate_templates ct
       JOIN users u ON ct.created_by = u.user_id
       WHERE ct.school_id = ? AND ct.deleted_at IS NULL
       ORDER BY ct.created_at DESC`,
      [school_id],
    );
    return rows;
  } finally {
    if (!connection) conn.release();
  }
}

export async function getTemplateById(
  certificate_template_id,
  school_id,
  connection = null,
) {
  const conn = connection || (await db.getConnection());
  try {
    const [rows] = await conn.query(
      `SELECT 
        ct.certificate_template_id,
        ct.school_id,
        ct.template_name,
        ct.certificate_type,
        ct.template_body,
        ct.header_text,
        ct.footer_text,
        ct.signature_label,
        ct.page_size,
        ct.is_active,
        ct.created_at,
        ct.updated_at,
        u.name AS created_by_name
       FROM certificate_templates ct
       JOIN users u ON ct.created_by = u.user_id
       WHERE ct.certificate_template_id = ? 
         AND ct.school_id = ? 
         AND ct.deleted_at IS NULL`,
      [certificate_template_id, school_id],
    );
    return rows[0] || null;
  } finally {
    if (!connection) conn.release();
  }
}

export async function updateTemplate(
  certificate_template_id,
  school_id,
  templateData,
  connection = null,
) {
  const conn = connection || (await db.getConnection());
  try {
    const {
      template_name,
      certificate_type,
      template_body,
      header_text,
      footer_text,
      signature_label,
      page_size,
      is_active,
    } = templateData;

    const [result] = await conn.query(
      `UPDATE certificate_templates
       SET 
         template_name = ?,
         certificate_type = ?,
         template_body = ?,
         header_text = ?,
         footer_text = ?,
         signature_label = ?,
         page_size = ?,
         is_active = ?,
         updated_at = CURRENT_TIMESTAMP
       WHERE certificate_template_id = ? 
         AND school_id = ? 
         AND deleted_at IS NULL`,
      [
        template_name,
        certificate_type,
        template_body,
        header_text,
        footer_text,
        signature_label,
        page_size,
        is_active,
        certificate_template_id,
        school_id,
      ],
    );
    return result;
  } finally {
    if (!connection) conn.release();
  }
}

export async function softDeleteTemplate(
  certificate_template_id,
  school_id,
  connection = null,
) {
  const conn = connection || (await db.getConnection());
  try {
    const [result] = await conn.query(
      `UPDATE certificate_templates
       SET deleted_at = CURRENT_TIMESTAMP
       WHERE certificate_template_id = ? 
         AND school_id = ? 
         AND deleted_at IS NULL`,
      [certificate_template_id, school_id],
    );
    return result;
  } finally {
    if (!connection) conn.release();
  }
}

// ==================== STUDENT CERTIFICATE QUERIES ====================

export async function getLastCertificateNo(school_id, connection = null) {
  const conn = connection || (await db.getConnection());
  try {
    const [rows] = await conn.query(
      `SELECT certificate_no 
       FROM student_certificates
       WHERE school_id = ? 
         AND deleted_at IS NULL
       ORDER BY student_certificate_id DESC
       LIMIT 1`,
      [school_id],
    );
    return rows[0] || null;
  } finally {
    if (!connection) conn.release();
  }
}

export async function createStudentCertificate(
  certificateData,
  connection = null,
) {
  const conn = connection || (await db.getConnection());
  try {
    const {
      school_id,
      student_id,
      certificate_template_id,
      certificate_no,
      issued_date,
      generated_by,
      remarks,
    } = certificateData;

    const [result] = await conn.query(
      `INSERT INTO student_certificates
        (school_id, student_id, certificate_template_id, 
         certificate_no, issued_date, generated_by, remarks)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        school_id,
        student_id,
        certificate_template_id,
        certificate_no,
        issued_date,
        generated_by,
        remarks,
      ],
    );
    return result;
  } finally {
    if (!connection) conn.release();
  }
}

export async function getStudentCertificates(
  student_id,
  school_id,
  connection = null,
) {
  const conn = connection || (await db.getConnection());
  try {
    const [rows] = await conn.query(
      `SELECT 
        sc.student_certificate_id,
        sc.certificate_no,
        sc.issued_date,
        sc.remarks,
        sc.created_at,
        ct.template_name,
        ct.certificate_type,
        u.name AS generated_by_name
       FROM student_certificates sc
       JOIN certificate_templates ct ON sc.certificate_template_id = ct.certificate_template_id
       JOIN users u ON sc.generated_by = u.user_id
       WHERE sc.student_id = ? 
         AND sc.school_id = ?
         AND sc.deleted_at IS NULL
       ORDER BY sc.created_at DESC`,
      [student_id, school_id],
    );
    return rows;
  } finally {
    if (!connection) conn.release();
  }
}

export async function getStudentCertificateById(
  student_certificate_id,
  school_id,
  connection = null,
) {
  const conn = connection || (await db.getConnection());
  try {
    const [rows] = await conn.query(
      `SELECT 
        sc.student_certificate_id,
        sc.certificate_no,
        sc.issued_date,
        sc.remarks,
        sc.created_at,
        ct.template_name,
        ct.certificate_type,
        ct.template_body,
        ct.header_text,
        ct.footer_text,
        ct.signature_label,
        ct.page_size,
        u.name AS generated_by_name
       FROM student_certificates sc
       JOIN certificate_templates ct ON sc.certificate_template_id = ct.certificate_template_id
       JOIN users u ON sc.generated_by = u.user_id
       WHERE sc.student_certificate_id = ? 
         AND sc.school_id = ?
         AND sc.deleted_at IS NULL`,
      [student_certificate_id, school_id],
    );
    return rows[0] || null;
  } finally {
    if (!connection) conn.release();
  }
}

// ==================== STUDENT DATA FOR PLACEHOLDERS ====================

export async function getStudentDataForCertificate(
  student_id,
  school_id,
  connection = null,
) {
  const conn = connection || (await db.getConnection());
  try {
    const [rows] = await conn.query(
      `SELECT 
        s.student_id,
        u.name AS student_name,
        s.admission_no,
        s.roll_no,
        s.father_name,
        s.mother_name,
        s.dob,
        s.gender,
        s.blood_group,
        s.academic_year,
        s.address,
        s.city,
        s.state,
        c.class_name,
        sec.section_name,
        sch.school_name,
        sch.school_code
       FROM students s
       JOIN users u ON s.user_id = u.user_id
       JOIN classes c ON s.class_id = c.class_id
       JOIN sections sec ON s.section_id = sec.section_id
       JOIN schools sch ON s.school_id = sch.school_id
       WHERE s.student_id = ? 
         AND s.school_id = ?
         AND s.deleted_at IS NULL
         AND s.status = 1`,
      [student_id, school_id],
    );
    return rows[0] || null;
  } finally {
    if (!connection) conn.release();
  }
}
