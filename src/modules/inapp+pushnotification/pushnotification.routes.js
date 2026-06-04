import express from "express";
import {
  createNotification,
  getMyNotifications,
  getUnreadCount,
  getNotificationById,
  markAsRead,
  markAllAsRead,
  updateNotification,
  deleteNotification,
  getNotificationRecipients,
  getSentNotifications,
  saveDeviceToken,
  subscribeUserToTopics,
} from "./pushnotification.controller.js";
import { authMiddleware } from "../../middlewares/auth.middleware.js";
import { checkPermission } from "../../middlewares/permission.middleware.js";

const router = express.Router();

///////////////////in-app notifications////////////////////////////

router.post(
  "/createNotification",
  authMiddleware,
  checkPermission("notification_send"),
  createNotification,
);

//Get all notifications for logged-in user
router.get(
  "/getMyNotifications",
  authMiddleware,
  checkPermission("notification_view"),
  getMyNotifications,
);

//// Get unread count for logged-in user
router.get(
  "/getUnreadCount",
  authMiddleware,
  checkPermission("notification_send"),
  getUnreadCount,
);

//// Get single notification by ID
router.get(
  "/getNotificationById/:id",
  authMiddleware,
  checkPermission("notification_view"),
  getNotificationById,
);

// Mark notification as read
router.put(
  "/markAsRead/:id",
  authMiddleware,
  checkPermission("notification_view"),
  markAsRead,
);

// Mark all notifications as read
router.put(
  "/markAllAsRead",
  authMiddleware,
  checkPermission("notification_view"),
  markAllAsRead,
);

// Update notification (only title/description/status)
router.put(
  "/updateNotification/:id",
  authMiddleware,
  checkPermission("notification_send"),
  updateNotification,
);

//we doing soft delete ,only updated deleted_at
router.delete(
  "/deleteNotification",
  authMiddleware,
  checkPermission("notification_send"),
  deleteNotification,
);

// Get notification recipients (admin view)
router.get(
  "/getNotificationRecipients/:id",
  authMiddleware,
  checkPermission("notification_send"),
  getNotificationRecipients,
);

//// Get sent notifications (by sender)
router.get(
  "/getSentNotifications",
  authMiddleware,
  checkPermission("notification_send"),
  getSentNotifications,
);

///////////////////////////push notification//////////////////////////////////////////
router.post("/saveDeviceToken", authMiddleware, saveDeviceToken);

router.post("/subscribeUserToTopics", authMiddleware, subscribeUserToTopics);

export default router;
