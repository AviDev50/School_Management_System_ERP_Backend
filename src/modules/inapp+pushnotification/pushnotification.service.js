import db from "../../config/db.js";
import * as pushNotificationModel from "./pushnotification.model.js";
import pushNotificationService from "../helper/pushNotificationService.js";

///////////////////in-app notifications////////////////////////////

//this api working for push and in-app both notification
export const createNotification = async ({
  school_id,
  sender_id,
  title,
  description,
  targets,
}) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Create notification
    const notificationId = await pushNotificationModel.createNotification(
      connection,
      { school_id, sender_id, title, description },
    );

    // 2. Create targets
    await pushNotificationModel.createNotificationTargets(connection, {
      notification_id: notificationId,
      school_id,
      targets,
    });

    // 3. Create recipients based on targets
    for (const target of targets) {
      const recipientIds = await getRecipientsByTarget(connection, {
        school_id,
        target,
      });

      //old when sender receives sended notification issue
      // if (recipientIds.length > 0) {
      //   await pushNotificationModel.createNotificationRecipients(connection, {
      //     notification_id: notificationId,
      //     school_id,
      //     recipient_ids: recipientIds,
      //   });
      // }

      //new
      if (recipientIds.length > 0) {
        // EXCLUDE SENDER from recipients
        const filteredRecipients = recipientIds.filter(
          (id) => id !== sender_id,
        );

        if (filteredRecipients.length > 0) {
          await pushNotificationModel.createNotificationRecipients(connection, {
            notification_id: notificationId,
            school_id,
            recipient_ids: filteredRecipients, // Sender excluded
          });
        }
      }
    }

    await connection.commit();

    // 4. PUSH NOTIFICATION BHEJO (transaction ke baad)
    // Transaction commit hone ke baad push bhejenge taaki DB rollback ho to push na jaye
    try {
      await sendPushNotifications(
        school_id,
        notificationId,
        title,
        description,
        targets,
        sender_id, //- new friday
      );
    } catch (pushError) {
      console.error("Push notification error:", pushError);
      // Push fail ho to bhi notification create ho gayi hai, so don't throw error
    }

    return {
      notification_id: notificationId,
      recipients_count: await pushNotificationModel.getRecipientsCount(
        connection,
        notificationId,
      ),
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

/**
 * Get recipients based on target type
 */
export const getRecipientsByTarget = async (
  connection,
  { school_id, target },
) => {
  const { target_type, target_user_id, class_id, section_id, role } = target;

  switch (target_type) {
    case "individual":
      return await pushNotificationModel.getIndividualRecipients(connection, {
        school_id,
        user_id: target_user_id,
      });

    case "class_section":
      return await pushNotificationModel.getClassSectionRecipients(connection, {
        school_id,
        class_id,
        section_id,
      });

    case "class":
      return await pushNotificationModel.getClassRecipients(connection, {
        school_id,
        class_id,
      });

    case "role_based":
      return await pushNotificationModel.getRoleBasedRecipients(connection, {
        school_id,
        role,
      });

    case "school_wide":
      return await pushNotificationModel.getSchoolWideRecipients(connection, {
        school_id,
      });

    default:
      return [];
  }
};

/**
 * Get notifications for logged-in user with pagination
 */
export const getMyNotifications = async ({
  recipient_id,
  school_id,
  page,
  limit,
  is_read,
}) => {
  const offset = (page - 1) * limit;

  const notifications = await pushNotificationModel.getMyNotifications({
    recipient_id,
    school_id,
    limit,
    offset,
    is_read,
  });

  const totalCount = await pushNotificationModel.getMyNotificationsCount({
    recipient_id,
    school_id,
    is_read,
  });

  const unreadCount = await pushNotificationModel.getUnreadCount({
    recipient_id,
    school_id,
  });

  return {
    unread_count: unreadCount,
    notifications,
    pagination: {
      current_page: page,
      per_page: limit,
      total_items: totalCount,
      total_pages: Math.ceil(totalCount / limit),
    },
  };
};

/**
 * Get unread notification count for user
 */
export const getUnreadCount = async ({ recipient_id, school_id }) => {
  return await pushNotificationModel.getUnreadCount({
    recipient_id,
    school_id,
  });
};

/**
 * Get single notification by ID for user
 */
export const getNotificationById = async ({
  notification_id,
  recipient_id,
  school_id,
}) => {
  return await pushNotificationModel.getNotificationById({
    notification_id,
    recipient_id,
    school_id,
  });
};

/**
 * Mark notification as read
 */
export const markAsRead = async ({ notification_id, recipient_id }) => {
  const result = await pushNotificationModel.markAsRead({
    notification_id,
    recipient_id,
  });

  return result.affectedRows > 0;
};

/**
 * Mark all notifications as read for user
 */
export const markAllAsRead = async ({ recipient_id, school_id }) => {
  return await pushNotificationModel.markAllAsRead({ recipient_id, school_id });
};

/**
 * Update notification (only if sender)
 */
export const updateNotification = async ({
  notification_id,
  school_id,
  sender_id,
  title,
  description,
  status,
}) => {
  // Check if user is the sender
  const notification = await pushNotificationModel.getNotificationBySender({
    notification_id,
    school_id,
    sender_id,
  });

  if (!notification) {
    return null;
  }

  const updateData = {};
  if (title !== undefined) updateData.title = title;
  if (description !== undefined) updateData.description = description;
  if (status !== undefined) updateData.status = status;

  if (Object.keys(updateData).length === 0) {
    return notification;
  }

  const result = await pushNotificationModel.updateNotification({
    notification_id,
    updateData,
  });

  return result.affectedRows > 0;
};

/**
 * Soft delete notification(s) (only if sender)
 */
export const deleteNotification = async ({
  notification_ids,
  is_all,
  school_id,
  sender_id,
}) => {
  if (is_all === 1) {
    // Delete all notifications by sender
    const result = await pushNotificationModel.deleteAllNotificationsBySender({
      school_id,
      sender_id,
    });
    return { deletedCount: result.affectedRows };
  } else {
    // Delete specific notifications by IDs
    let deletedCount = 0;

    for (const notification_id of notification_ids) {
      // Check if user is the sender
      const notification = await pushNotificationModel.getNotificationBySender({
        notification_id,
        school_id,
        sender_id,
      });

      if (notification) {
        const result = await pushNotificationModel.deleteNotification({
          notification_id,
        });
        if (result.affectedRows > 0) {
          deletedCount++;
        }
      }
    }

    return { deletedCount };
  }
};

/**
 * Get recipients of a notification (admin view)
 */
export const getNotificationRecipients = async ({
  notification_id,
  school_id,
  page,
  limit,
  is_read,
}) => {
  const offset = (page - 1) * limit;

  const recipients = await pushNotificationModel.getNotificationRecipients({
    notification_id,
    school_id,
    limit,
    offset,
    is_read,
  });

  const totalCount = await pushNotificationModel.getNotificationRecipientsCount(
    {
      notification_id,
      school_id,
      is_read,
    },
  );

  return {
    recipients,
    pagination: {
      current_page: page,
      per_page: limit,
      total_items: totalCount,
      total_pages: Math.ceil(totalCount / limit),
    },
  };
};

/**
 * Get sent notifications by sender
 */
export const getSentNotifications = async ({
  sender_id,
  school_id,
  page,
  limit,
}) => {
  const offset = (page - 1) * limit;

  const notifications = await pushNotificationModel.getSentNotifications({
    sender_id,
    school_id,
    limit,
    offset,
  });

  const totalCount = await pushNotificationModel.getSentNotificationsCount({
    sender_id,
    school_id,
  });

  // Add recipients count for each notification
  for (const notification of notifications) {
    notification.recipients_count =
      await pushNotificationModel.getRecipientsCount(
        null,
        notification.notification_id,
      );
    notification.read_count = await pushNotificationModel.getReadCount(
      null,
      notification.notification_id,
    );
  }

  return {
    notifications,
    pagination: {
      current_page: page,
      per_page: limit,
      total_items: totalCount,
      total_pages: Math.ceil(totalCount / limit),
    },
  };
};

////////////////////////push-notification/////////////////////////////
// services/schoolAdminService.js

// 1. Save Device Token
export async function saveDeviceToken(user_id, device_token, device_type) {
  return await pushNotificationModel.saveDeviceToken(
    user_id,
    device_token,
    device_type,
  );
}

// 2. Subscribe User to Topics
export async function subscribeUserToTopics(user_id, school_id) {
  // Get user details
  const user = await pushNotificationModel.getUserByIId(user_id, school_id);
  if (!user) {
    throw new Error("User not found");
  }

  const topics = [
    `school_${user.school_id}`,
    `school_${user.school_id}_role_${user.role}`,
  ];

  // If student, add class/section topics
  if (user.role === "student") {
    const student = await pushNotificationModel.getStudentByUserId(user_id);
    if (student && student.class_id && student.section_id) {
      topics.push(`school_${user.school_id}_class_${student.class_id}`);
      topics.push(
        `school_${user.school_id}_class_${student.class_id}_section_${student.section_id}`,
      );
    }
  }

  // Subscribe to topics
  await pushNotificationService.subscribeToTopics(user_id, topics);

  return topics;
}

// Helper: Get recipients by targets
async function getRecipientsByTargets(school_id, targets) {
  const recipientSet = new Set();

  for (const target of targets) {
    let users = [];

    if (target.target_type === "individual") {
      users = [target.target_user_id];
    } else if (target.target_type === "class_section") {
      users = await pushNotificationModel.getUsersByClassSection(
        school_id,
        target.class_id,
        target.section_id,
      );
    } else if (target.target_type === "class") {
      users = await pushNotificationModel.getUsersByClass(
        school_id,
        target.class_id,
      );
    } else if (target.target_type === "role_based") {
      users = await pushNotificationModel.getUsersByRole(
        school_id,
        target.role,
      );
    } else if (target.target_type === "school_wide") {
      users = await pushNotificationModel.getUsersBySchool(school_id);
    }

    users.forEach((user_id) => recipientSet.add(user_id));
  }

  return Array.from(recipientSet);
}

// Helper: Send push notifications
async function sendPushNotifications(
  school_id,
  notification_id,
  title,
  description,
  targets,
  sender_id, //- new friday
) {
  const notification = { notification_id, title, description,sender_id: String(sender_id) };

  for (const target of targets) {
    if (target.target_type === "individual") {
      // Token-based
      await pushNotificationService.sendToUser(
        target.target_user_id,
        notification,
      );
    } else if (target.target_type === "class_section") {
      // Topic-based
      const topic = `school_${school_id}_class_${target.class_id}_section_${target.section_id}`;
      await pushNotificationService.sendToTopic(topic, notification);
    } else if (target.target_type === "class") {
      const topic = `school_${school_id}_class_${target.class_id}`;
      await pushNotificationService.sendToTopic(topic, notification);
    } else if (target.target_type === "role_based") {
      const topic = `school_${school_id}_role_${target.role}`;
      await pushNotificationService.sendToTopic(topic, notification);
    } else if (target.target_type === "school_wide") {
      const topic = `school_${school_id}`;
      await pushNotificationService.sendToTopic(topic, notification);
    }
  }
}
