import db from "../../config/db.js";

export async function getCmsPageByType(page_type) {
  const [rows] = await db.query(
    `SELECT cms_page_id, page_type, title, content, status
     FROM cms_pages 
     WHERE page_type = ? AND deleted_at IS NULL`,
    [page_type],
  );
  return rows[0] || null;
}

export async function getAllCmsPages() {
  const [rows] = await db.query(
    `SELECT cms_page_id, page_type, title, status, created_at, updated_at
     FROM cms_pages 
     WHERE deleted_at IS NULL`,
  );
  return rows;
}

export async function createCmsPage(page_type, title, content) {
  const [result] = await db.query(
    `INSERT INTO cms_pages (page_type, title, content) 
     VALUES (?, ?, ?)`,
    [page_type, title, content],
  );
  return result.insertId;
}

export async function updateCmsPage(page_type, title, content) {
  const [result] = await db.query(
    `UPDATE cms_pages 
     SET title = ?, content = ?, updated_at = CURRENT_TIMESTAMP
     WHERE page_type = ? AND deleted_at IS NULL`,
    [title, content, page_type],
  );
  return result.affectedRows;
}
