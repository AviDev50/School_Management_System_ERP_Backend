import { validationResult, body, param, query } from "express-validator";
import * as pushNotificationService from "./pushnotification.service.js";

///////////////////in-app notifications////////////////////////////

// ===================================================================
// VALIDATION RULES
// ===================================================================

const createNotificationValidation = [
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Title is required")
    .isLength({ max: 200 })
    .withMessage("Title must not exceed 200 characters"),

  body("description").trim().notEmpty().withMessage("Description is required"),

  body("targets")
    .isArray({ min: 1 })
    .withMessage("At least one target is required"),

  body("targets.*.target_type")
    .isIn(["individual", "class_section", "class", "role_based", "school_wide"])
    .withMessage("Invalid target type"),

  body("targets.*.target_user_id")
    .optional()
    .isInt()
    .withMessage("Target user ID must be an integer"),

  body("targets.*.class_id")
    .optional()
    .isInt()
    .withMessage("Class ID must be an integer"),

  body("targets.*.section_id")
    .optional()
    .isInt()
    .withMessage("Section ID must be an integer"),

  body("targets.*.role")
    .optional()
    .isIn(["school_admin", "teacher", "student", "accountant", "parent"])
    .withMessage("Invalid role"),
];

const updateNotificationValidation = [
  param("id").isInt().withMessage("Notification ID must be an integer"),

  body("title")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Title cannot be empty")
    .isLength({ max: 200 })
    .withMessage("Title must not exceed 200 characters"),

  body("description")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Description cannot be empty"),

  body("status")
    .optional()
    .isInt({ min: 0, max: 1 })
    .withMessage("Status must be 0 or 1"),
];

const deleteNotificationValidation = [
  body("notification_ids")
    .optional()
    .isArray({ min: 1 })
    .withMessage("notification_ids must be a non-empty array"),

  body("notification_ids.*")
    .optional()
    .isInt()
    .withMessage("Each notification_id must be an integer"),

  body("is_all").isInt({ min: 0, max: 1 }).withMessage("is_all must be 0 or 1"),
];

const idParamValidation = [
  param("id").isInt().withMessage("Notification ID must be an integer"),
];

const paginationValidation = [
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Page must be a positive integer"),

  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("Limit must be between 1 and 100"),

  query("is_read")
    .optional()
    .isIn(["0", "1", "true", "false"])
    .withMessage("is_read must be 0, 1, true, or false"),
];

export const createNotification = [
  ...createNotificationValidation,
  async (req, res) => {
    try {
      // Validation check
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: errors.array(),
        });
      }

      const { title, description, targets } = req.body;
      const school_id = req.user.school_id;
      const sender_id = req.user.user_id;

      // Validate targets structure
      for (const target of targets) {
        const { target_type, target_user_id, class_id, section_id, role } =
          target;

        if (target_type === "individual" && !target_user_id) {
          return res.status(400).json({
            success: false,
            message: "target_user_id is required for individual target type",
          });
        }

        if (target_type === "class_section" && (!class_id || !section_id)) {
          return res.status(400).json({
            success: false,
            message:
              "class_id and section_id are required for class_section target type",
          });
        }

        if (target_type === "class" && !class_id) {
          return res.status(400).json({
            success: false,
            message: "class_id is required for class target type",
          });
        }

        if (target_type === "role_based" && !role) {
          return res.status(400).json({
            success: false,
            message: "role is required for role_based target type",
          });
        }
      }

      const result = await pushNotificationService.createNotification({
        school_id,
        sender_id,
        title,
        description,
        targets,
      });

      res.status(201).json({
        success: true,
        message: "Notification created successfully",
        data: result,
      });
    } catch (error) {
      console.error("Error in createNotification:", error);
      res.status(500).json({
        success: false,
        message: error.message || "Failed to create notification",
      });
    }
  },
];

/**
 * Get all notifications for logged-in user OR single notification by ID
 * GET /api/notifications/my-notifications
 * GET /api/notifications/my-notifications?id=123
 */
export const getMyNotifications = [
  ...paginationValidation,
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: errors.array(),
        });
      }

      const recipient_id = req.user.user_id;
      const school_id = req.user.school_id;
      const notification_id = req.query.id ? parseInt(req.query.id) : null;

      // If ID provided, return single notification
      if (notification_id) {
        const notification = await pushNotificationService.getNotificationById({
          notification_id,
          recipient_id,
          school_id,
        });

        if (!notification) {
          return res.status(404).json({
            success: false,
            message: "Notification not found",
          });
        }

        return res.status(200).json({
          success: true,
          message: "Notification retrieved successfully",
          data: notification,
        });
      }

      // Otherwise return list with unread count
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;
      const is_read =
        req.query.is_read !== undefined
          ? req.query.is_read === "1" || req.query.is_read === "true"
            ? 1
            : 0
          : undefined;

      const result = await pushNotificationService.getMyNotifications({
        recipient_id,
        school_id,
        page,
        limit,
        is_read,
      });

      res.status(200).json({
        success: true,
        message: "Notifications retrieved successfully",
        data: {
          unread_count: result.unread_count,
          notifications: result.notifications,
        },
        pagination: result.pagination,
      });
    } catch (error) {
      console.error("Error in getMyNotifications:", error);
      res.status(500).json({
        success: false,
        message: error.message || "Failed to retrieve notifications",
      });
    }
  },
];

export const getUnreadCount = async (req, res) => {
  try {
    const recipient_id = req.user.user_id;
    const school_id = req.user.school_id;

    const count = await pushNotificationService.getUnreadCount({
      recipient_id,
      school_id,
    });

    res.status(200).json({
      success: true,
      message: "Unread count retrieved successfully",
      data: { unread_count: count },
    });
  } catch (error) {
    console.error("Error in getUnreadCount:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to retrieve unread count",
    });
  }
};

export const getNotificationById = [
  ...idParamValidation,
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: errors.array(),
        });
      }

      const notification_id = parseInt(req.params.id);
      const recipient_id = req.user.user_id;
      const school_id = req.user.school_id;

      const notification = await pushNotificationService.getNotificationById({
        notification_id,
        recipient_id,
        school_id,
      });

      if (!notification) {
        return res.status(404).json({
          success: false,
          message: "Notification not found",
        });
      }

      res.status(200).json({
        success: true,
        message: "Notification retrieved successfully",
        data: notification,
      });
    } catch (error) {
      console.error("Error in getNotificationById:", error);
      res.status(500).json({
        success: false,
        message: error.message || "Failed to retrieve notification",
      });
    }
  },
];

export const markAsRead = [
  ...idParamValidation,
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: errors.array(),
        });
      }

      const notification_id = parseInt(req.params.id);
      const recipient_id = req.user.user_id;

      const result = await pushNotificationService.markAsRead({
        notification_id,
        recipient_id,
      });

      if (!result) {
        return res.status(404).json({
          success: false,
          message: "Notification not found or already read",
        });
      }

      res.status(200).json({
        success: true,
        message: "Notification marked as read",
      });
    } catch (error) {
      console.error("Error in markAsRead:", error);
      res.status(500).json({
        success: false,
        message: error.message || "Failed to mark notification as read",
      });
    }
  },
];

export const markAllAsRead = async (req, res) => {
  try {
    const recipient_id = req.user.user_id;
    const school_id = req.user.school_id;

    const result = await pushNotificationService.markAllAsRead({
      recipient_id,
      school_id,
    });

    res.status(200).json({
      success: true,
      message: `${result.affectedRows} notifications marked as read`,
    });
  } catch (error) {
    console.error("Error in markAllAsRead:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to mark all notifications as read",
    });
  }
};

export const updateNotification = [
  ...updateNotificationValidation,
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: errors.array(),
        });
      }

      const notification_id = parseInt(req.params.id);
      const school_id = req.user.school_id;
      const sender_id = req.user.user_id;
      const { title, description, status } = req.body;

      const result = await pushNotificationService.updateNotification({
        notification_id,
        school_id,
        sender_id,
        title,
        description,
        status,
      });

      if (!result) {
        return res.status(404).json({
          success: false,
          message: "Notification not found or unauthorized",
        });
      }

      res.status(200).json({
        success: true,
        message: "Notification updated successfully",
      });
    } catch (error) {
      console.error("Error in updateNotification:", error);
      res.status(500).json({
        success: false,
        message: error.message || "Failed to update notification",
      });
    }
  },
];

/**
 * Soft delete notification(s)
 * DELETE /api/notifications
 * Body: { notification_ids: [1,2,3], is_all: 0 } or { is_all: 1 }
 */
export const deleteNotification = [
  ...deleteNotificationValidation,
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: errors.array(),
        });
      }

      const { notification_ids, is_all } = req.body;
      const school_id = req.user.school_id;
      const sender_id = req.user.user_id;

      // Validate: Either is_all=1 OR notification_ids array required
      if (
        is_all !== 1 &&
        (!notification_ids || notification_ids.length === 0)
      ) {
        return res.status(400).json({
          success: false,
          message: "notification_ids array is required when is_all is not 1",
        });
      }

      const result = await pushNotificationService.deleteNotification({
        notification_ids: is_all === 1 ? null : notification_ids,
        is_all,
        school_id,
        sender_id,
      });

      if (result.deletedCount === 0) {
        return res.status(404).json({
          success: false,
          message: "No notifications found to delete or unauthorized",
        });
      }

      res.status(200).json({
        success: true,
        message: `${result.deletedCount} notification(s) deleted successfully`,
        data: { deleted_count: result.deletedCount },
      });
    } catch (error) {
      console.error("Error in deleteNotification:", error);
      res.status(500).json({
        success: false,
        message: error.message || "Failed to delete notification",
      });
    }
  },
];

export const getNotificationRecipients = [
  ...idParamValidation,
  ...paginationValidation,
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: errors.array(),
        });
      }

      const notification_id = parseInt(req.params.id);
      const school_id = req.user.school_id;
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 50;
      const is_read =
        req.query.is_read !== undefined
          ? req.query.is_read === "1" || req.query.is_read === "true"
            ? 1
            : 0
          : undefined;

      const result = await pushNotificationService.getNotificationRecipients({
        notification_id,
        school_id,
        page,
        limit,
        is_read,
      });

      res.status(200).json({
        success: true,
        message: "Recipients retrieved successfully",
        data: result.recipients,
        pagination: result.pagination,
      });
    } catch (error) {
      console.error("Error in getNotificationRecipients:", error);
      res.status(500).json({
        success: false,
        message: error.message || "Failed to retrieve recipients",
      });
    }
  },
];

export const getSentNotifications = [
  ...paginationValidation,
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: errors.array(),
        });
      }

      const sender_id = req.user.user_id;
      const school_id = req.user.school_id;
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;

      const result = await pushNotificationService.getSentNotifications({
        sender_id,
        school_id,
        page,
        limit,
      });

      res.status(200).json({
        success: true,
        message: "Sent notifications retrieved successfully",
        data: result.notifications,
        pagination: result.pagination,
      });
    } catch (error) {
      console.error("Error in getSentNotifications:", error);
      res.status(500).json({
        success: false,
        message: error.message || "Failed to retrieve sent notifications",
      });
    }
  },
];

////////////////////////push-notification/////////////////////////////

// 1. Save Device Token API
export async function saveDeviceToken(req, res) {
  const { device_token, device_type } = req.body;
  const user_id = req.user.user_id; // Auth se milega

  // Validation
  if (!device_token) {
    return res
      .status(400)
      .json({ success: false, message: "device_token is required" });
  }
  if (!device_type) {
    return res
      .status(400)
      .json({ success: false, message: "device_type is required" });
  }
  if (!["android", "ios", "web"].includes(device_type)) {
    return res
      .status(400)
      .json({
        success: false,
        message: "device_type must be android, ios, or web",
      });
  }

  try {
    await pushNotificationService.saveDeviceToken(
      user_id,
      device_token,
      device_type,
    );
    return res
      .status(200)
      .json({ success: true, message: "Device token saved successfully" });
  } catch (error) {
    console.error("Error saving device token:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to save device token" });
  }
}

// 2. Subscribe User to Topics API
export async function subscribeUserToTopics(req, res) {
  const user_id = req.user.user_id;
  const school_id = req.user.school_id;

  try {
    const topics = await pushNotificationService.subscribeUserToTopics(
      user_id,
      school_id,
    );
    return res
      .status(200)
      .json({
        success: true,
        message: "User subscribed to topics successfully",
        topics,
      });
  } catch (error) {
    console.error("Error subscribing user to topics:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to subscribe user to topics" });
  }
}
