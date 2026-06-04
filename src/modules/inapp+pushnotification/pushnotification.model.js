import db from "../../config/db.js";

///////////////////in-app notifications//////////////////////////// //////////////////////////////////////////

// ===================================================================
// NOTIFICATION MODEL - DATABASE QUERIES
// ===================================================================

/**
 * Create a notification
 */
export const createNotification = async (
  connection,
  { school_id, sender_id, title, description },
) => {
  const query = `
    INSERT INTO notifications (school_id, sender_id, title, description)
    VALUES (?, ?, ?, ?)
  `;

  const [result] = await connection.query(query, [
    school_id,
    sender_id,
    title,
    description,
  ]);
  return result.insertId;
};

/**
 * Create notification targets
 */
export const createNotificationTargets = async (
  connection,
  { notification_id, school_id, targets },
) => {
  const values = targets.map((target) => [
    school_id,
    notification_id,
    target.target_type,
    target.target_user_id || null,
    target.class_id || null,
    target.section_id || null,
    target.role || null,
  ]);

  const query = `
    INSERT INTO notification_targets 
    (school_id, notification_id, target_type, target_user_id, class_id, section_id, role)
    VALUES ?
  `;

  const [result] = await connection.query(query, [values]);
  return result;
};

/**
 * Create notification recipients in bulk
 */
export const createNotificationRecipients = async (
  connection,
  { notification_id, school_id, recipient_ids },
) => {
  if (recipient_ids.length === 0) return;

  const values = recipient_ids.map((recipient_id) => [
    school_id,
    notification_id,
    recipient_id,
  ]);

  const query = `
    INSERT IGNORE INTO notification_recipients 
    (school_id, notification_id, recipient_id)
    VALUES ?
  `;

  const [result] = await connection.query(query, [values]);
  return result;
};

/**
 * Get total recipients count for a notification
 */
export const getRecipientsCount = async (connection, notification_id) => {
  const query = `
    SELECT COUNT(*) AS count
    FROM notification_recipients
    WHERE notification_id = ?
  `;

  const conn = connection || db;
  const [rows] = await conn.query(query, [notification_id]);
  return rows[0].count;
};

// ===================================================================
// GET RECIPIENTS BY TARGET TYPE
// ===================================================================

/**
 * Get individual recipient
 */
export const getIndividualRecipients = async (
  connection,
  { school_id, user_id },
) => {
  const query = `
    SELECT user_id
    FROM users
    WHERE school_id = ? AND user_id = ? AND status = 1
  `;

  const [rows] = await connection.query(query, [school_id, user_id]);
  return rows.map((row) => row.user_id);
};

/**
 * Get recipients by class and section
 */
export const getClassSectionRecipients = async (
  connection,
  { school_id, class_id, section_id },
) => {
  const query = `
    SELECT user_id
    FROM students
    WHERE school_id = ? 
      AND class_id = ? 
      AND section_id = ?
      AND status = 1
      AND deleted_at IS NULL
  `;

  const [rows] = await connection.query(query, [
    school_id,
    class_id,
    section_id,
  ]);
  return rows.map((row) => row.user_id);
};

/**
 * Get recipients by class (all sections)
 */
export const getClassRecipients = async (
  connection,
  { school_id, class_id },
) => {
  const query = `
    SELECT user_id
    FROM students
    WHERE school_id = ? 
      AND class_id = ?
      AND status = 1
      AND deleted_at IS NULL
  `;

  const [rows] = await connection.query(query, [school_id, class_id]);
  return rows.map((row) => row.user_id);
};

/**
 * Get recipients by role
 */
export const getRoleBasedRecipients = async (
  connection,
  { school_id, role },
) => {
  const query = `
    SELECT user_id
    FROM users
    WHERE school_id = ? 
      AND role = ?
      AND status = 1
  `;

  const [rows] = await connection.query(query, [school_id, role]);
  return rows.map((row) => row.user_id);
};

/**
 * Get all users in school (school-wide)
 */
export const getSchoolWideRecipients = async (connection, { school_id }) => {
  const query = `
    SELECT user_id
    FROM users
    WHERE school_id = ? AND status = 1
  `;

  const [rows] = await connection.query(query, [school_id]);
  return rows.map((row) => row.user_id);
};

// ===================================================================
// GET NOTIFICATIONS FOR USER
// ===================================================================

/**
 * Get notifications for logged-in user
 */
export const getMyNotifications = async ({
  recipient_id,
  school_id,
  limit,
  offset,
  is_read,
}) => {
  let query = `
    SELECT 
      n.notification_id,
      n.title,
      n.description,
      n.created_at,
      n.status,
      nr.is_read,
      nr.read_at,
      u.name AS sender_name,
      u.role AS sender_role,
	  u.user_email AS sender_email
    FROM notification_recipients nr
    INNER JOIN notifications n ON nr.notification_id = n.notification_id
    INNER JOIN users u ON n.sender_id = u.user_id
    WHERE nr.recipient_id = ? 
      AND nr.school_id = ?
      AND n.deleted_at IS NULL
      AND n.status = 1
  `;

  const params = [recipient_id, school_id];

  if (is_read !== undefined) {
    query += ` AND nr.is_read = ?`;
    params.push(is_read);
  }

  query += ` ORDER BY n.created_at DESC LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  const [rows] = await db.query(query, params);
  return rows;
};

/**
 * Get total count of notifications for user
 */
export const getMyNotificationsCount = async ({
  recipient_id,
  school_id,
  is_read,
}) => {
  let query = `
    SELECT COUNT(*) AS total
    FROM notification_recipients nr
    INNER JOIN notifications n ON nr.notification_id = n.notification_id
    WHERE nr.recipient_id = ? 
      AND nr.school_id = ?
      AND n.deleted_at IS NULL
      AND n.status = 1
  `;

  const params = [recipient_id, school_id];

  if (is_read !== undefined) {
    query += ` AND nr.is_read = ?`;
    params.push(is_read);
  }

  const [rows] = await db.query(query, params);
  return rows[0].total;
};

/**
 * Get unread notification count
 */
export const getUnreadCount = async ({ recipient_id, school_id }) => {
  const query = `
    SELECT COUNT(*) AS unread_count
    FROM notification_recipients nr
    INNER JOIN notifications n ON nr.notification_id = n.notification_id
    WHERE nr.recipient_id = ? 
      AND nr.school_id = ?
      AND nr.is_read = 0
      AND n.deleted_at IS NULL
      AND n.status = 1
  `;

  const [rows] = await db.query(query, [recipient_id, school_id]);
  return rows[0].unread_count;
};

/**
 * Get single notification by ID for user
 */
export const getNotificationById = async ({
  notification_id,
  recipient_id,
  school_id,
}) => {
  const query = `
    SELECT 
      n.notification_id,
      n.title,
      n.description,
      n.created_at,
      n.status,
      nr.is_read,
      nr.read_at,
      u.name AS sender_name,
      u.role AS sender_role,
      u.user_email AS sender_email
    FROM notification_recipients nr
    INNER JOIN notifications n ON nr.notification_id = n.notification_id
    INNER JOIN users u ON n.sender_id = u.user_id
    WHERE n.notification_id = ?
      AND nr.recipient_id = ?
      AND nr.school_id = ?
      AND n.deleted_at IS NULL
  `;

  const [rows] = await db.query(query, [
    notification_id,
    recipient_id,
    school_id,
  ]);
  return rows[0] || null;
};

// ===================================================================
// MARK AS READ
// ===================================================================

/**
 * Mark notification as read
 */
export const markAsRead = async ({ notification_id, recipient_id }) => {
  const query = `
    UPDATE notification_recipients
    SET is_read = 1, read_at = CURRENT_TIMESTAMP
    WHERE notification_id = ? 
      AND recipient_id = ?
      AND is_read = 0
  `;

  const [result] = await db.query(query, [notification_id, recipient_id]);
  return result;
};

/**
 * Mark all notifications as read
 */
export const markAllAsRead = async ({ recipient_id, school_id }) => {
  const query = `
    UPDATE notification_recipients
    SET is_read = 1, read_at = CURRENT_TIMESTAMP
    WHERE recipient_id = ? 
      AND school_id = ?
      AND is_read = 0
  `;

  const [result] = await db.query(query, [recipient_id, school_id]);
  return result;
};

// ===================================================================
// UPDATE & DELETE NOTIFICATIONS
// ===================================================================

/**
 * Get notification by sender (for authorization)
 */
export const getNotificationBySender = async ({
  notification_id,
  school_id,
  sender_id,
}) => {
  const query = `
    SELECT notification_id
    FROM notifications
    WHERE notification_id = ?
      AND school_id = ?
      AND sender_id = ?
      AND deleted_at IS NULL
  `;

  const [rows] = await db.query(query, [notification_id, school_id, sender_id]);
  return rows[0] || null;
};

/**
 * Update notification
 */
export const updateNotification = async ({ notification_id, updateData }) => {
  const fields = Object.keys(updateData)
    .map((key) => `${key} = ?`)
    .join(", ");

  const values = Object.values(updateData);
  values.push(notification_id);

  const query = `
    UPDATE notifications
    SET ${fields}
    WHERE notification_id = ?
  `;

  const [result] = await db.query(query, values);
  return result;
};

/**
 * Soft delete all notifications by sender
 */
export const deleteAllNotificationsBySender = async ({
  school_id,
  sender_id,
}) => {
  const query = `
    UPDATE notifications
    SET deleted_at = CURRENT_TIMESTAMP
    WHERE school_id = ?
      AND sender_id = ?
      AND deleted_at IS NULL
  `;

  const [result] = await db.query(query, [school_id, sender_id]);
  return result;
};

/**
 * Soft delete notification
 */
export const deleteNotification = async ({ notification_id }) => {
  const query = `
    UPDATE notifications
    SET deleted_at = CURRENT_TIMESTAMP
    WHERE notification_id = ?
  `;

  const [result] = await db.query(query, [notification_id]);
  return result;
};

// ===================================================================
// GET NOTIFICATION RECIPIENTS (ADMIN VIEW)
// ===================================================================

/**
 * Get recipients of a notification
 */
export const getNotificationRecipients = async ({
  notification_id,
  school_id,
  limit,
  offset,
  is_read,
}) => {
  let query = `
    SELECT 
      u.user_id,
      u.name,
      u.user_email,
      u.role,
      nr.is_read,
      nr.read_at,
      nr.created_at AS sent_at
    FROM notification_recipients nr
    INNER JOIN users u ON nr.recipient_id = u.user_id
    WHERE nr.notification_id = ?
      AND nr.school_id = ?
  `;

  const params = [notification_id, school_id];

  if (is_read !== undefined) {
    query += ` AND nr.is_read = ?`;
    params.push(is_read);
  }

  query += ` ORDER BY nr.is_read ASC, u.name ASC LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  const [rows] = await db.query(query, params);
  return rows;
};

/**
 * Get recipients count
 */
export const getNotificationRecipientsCount = async ({
  notification_id,
  school_id,
  is_read,
}) => {
  let query = `
    SELECT COUNT(*) AS total
    FROM notification_recipients
    WHERE notification_id = ?
      AND school_id = ?
  `;

  const params = [notification_id, school_id];

  if (is_read !== undefined) {
    query += ` AND is_read = ?`;
    params.push(is_read);
  }

  const [rows] = await db.query(query, params);
  return rows[0].total;
};

// ===================================================================
// GET SENT NOTIFICATIONS
// ===================================================================

/**
 * Get sent notifications by sender
 */
export const getSentNotifications = async ({
  sender_id,
  school_id,
  limit,
  offset,
}) => {
  const query = `
    SELECT 
      n.notification_id,
      n.title,
      n.description,
      n.status,
      n.created_at,
      n.updated_at
    FROM notifications n
    WHERE n.sender_id = ?
      AND n.school_id = ?
      AND n.deleted_at IS NULL
    ORDER BY n.created_at DESC
    LIMIT ? OFFSET ?
  `;

  const [rows] = await db.query(query, [sender_id, school_id, limit, offset]);
  return rows;
};

/**
 * Get sent notifications count
 */
export const getSentNotificationsCount = async ({ sender_id, school_id }) => {
  const query = `
    SELECT COUNT(*) AS total
    FROM notifications
    WHERE sender_id = ?
      AND school_id = ?
      AND deleted_at IS NULL
  `;

  const [rows] = await db.query(query, [sender_id, school_id]);
  return rows[0].total;
};

/**
 * Get read count for a notification
 */
export const getReadCount = async (connection, notification_id) => {
  const query = `
    SELECT COUNT(*) AS count
    FROM notification_recipients
    WHERE notification_id = ? AND is_read = 1
  `;

  const conn = connection || db;
  const [rows] = await conn.query(query, [notification_id]);
  return rows[0].count;
};

////////////////////////push-notification/////////////////////////////

// Save device token
export async function saveDeviceToken(user_id, device_token, device_type) {
  const query = `
    INSERT INTO device_tokens (user_id, device_token, device_type) 
    VALUES (?, ?, ?)
    ON DUPLICATE KEY UPDATE 
      is_active = 1, 
      updated_at = CURRENT_TIMESTAMP
  `;
  const [result] = await db.query(query, [user_id, device_token, device_type]);
  return result;
}

//for subscribeUserToTopics service
export async function getUserByIId(user_id, school_id) {
  const [rows] = await db.query(
    `SELECT user_id, name, role, school_id FROM users WHERE user_id = ? AND school_id = ? AND status = 1`,
    [user_id, school_id],
  );
  return rows[0] || null;
}

// Get student by user ID
export async function getStudentByUserId(user_id) {
  const query = `SELECT class_id, section_id FROM students WHERE user_id = ? AND status = 1`;
  const [rows] = await db.query(query, [user_id]);
  return rows[0];
}

// Get users by class and section
export async function getUsersByClassSection(school_id, class_id, section_id) {
  const query = `
    SELECT u.user_id 
    FROM users u
    INNER JOIN students s ON u.user_id = s.user_id
    WHERE u.school_id = ? AND s.class_id = ? AND s.section_id = ? AND u.status = 1 AND s.status = 1
  `;
  const [rows] = await db.query(query, [school_id, class_id, section_id]);
  return rows.map((r) => r.user_id);
}

// Get users by class
export async function getUsersByClass(school_id, class_id) {
  const query = `
    SELECT u.user_id 
    FROM users u
    INNER JOIN students s ON u.user_id = s.user_id
    WHERE u.school_id = ? AND s.class_id = ? AND u.status = 1 AND s.status = 1
  `;
  const [rows] = await db.query(query, [school_id, class_id]);
  return rows.map((r) => r.user_id);
}

// Get users by role
export async function getUsersByRole(school_id, role) {
  const query =
    "SELECT user_id, name FROM users WHERE role = ? AND school_id = ? AND status = 1";
  const [rows] = await db.query(query, [school_id, role]);
  return rows.map((r) => r.user_id);
}

// Get all users by school
export async function getUsersBySchool(school_id) {
  const query = "SELECT user_id FROM users WHERE school_id = ? AND status = 1";
  const [rows] = await db.query(query, [school_id]);
  return rows.map((r) => r.user_id);
}

// Get user device tokens
export async function getUserDeviceTokens(user_id) {
  const query =
    "SELECT device_token FROM device_tokens WHERE user_id = ? AND is_active = 1";
  const [rows] = await db.query(query, [user_id]);
  return rows.map((r) => r.device_token);
}

// Deactivate device tokens
export async function deactivateDeviceTokens(tokens) {
  if (tokens.length === 0) return;
  const query =
    "UPDATE device_tokens SET is_active = 0 WHERE device_token IN (?)";
  const [result] = await db.query(query, [tokens]);
  return result;
}
