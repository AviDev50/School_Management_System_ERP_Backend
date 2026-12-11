import * as teacherService from './teacher.service.js';
import * as pushNotificationService from "../inapp+pushnotification/pushnotification.service.js";

export async function updateTeacher(req, res) {
  try {
    const { school_id } = req.user;
    const { teacher_id,qualification,experience_years } = req.body;

    if (!teacher_id) {
      return res.status(400).json({ message: "Teacher ID required" });
    }

    // sirf yahi fields update hongi
    const data = { qualification,experience_years };

    const result = await teacherService.updateTeacherService(
      teacher_id,
      school_id,
      data
    );

    return res.json({
      success: true,
      message: "Teacher updated successfully",
      data: result
    });

  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
}

export async function createClassNotification(req, res) {
  try {
      const { school_id } = req.user;
      const { teacher_id,qualification,experience_years } = req.body;
    const result =
      await teacherService.sendClassNotification(
        school_id,
        req.body
      );

    res.status(201).json({
      success: true,
      message: 'Notification sent successfully',
      data: result
    });

  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
}

export async function getMyNotifications(req, res) {
  try {
    const notifications = await pushNotificationService.getMyNotifications({
      recipient_id: req.user.user_id,
      school_id: req.user.school_id,
      page: 1,
      limit: 20,
      is_read: undefined,
    });

    res.json({
      success: true,
      data: notifications
    });

  } catch (error) {
    res.status(403).json({
      success: false,
      message: error.message
    });
  }
}

export async function getTeacherByIdTeacherSide(req, res) {
  try {
    const teacher_id = req.user.teacher_id;
    const school_id = req.user.school_id;

    const data = await teacherService.getTeacherByIdService(
      teacher_id,
      school_id,
      req,
    );

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Teacher not found",
      });
    }

    return res.json({
      success: true,
      data,
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
}

export async function getTeacherAttendanceForTeacherSide(req, res) {
  try {
    const { school_id, teacher_id, role } = req.user;

    if (role !== "teacher") {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    const data =
      await teacherService.getTeacherAttendanceForTeacherSideService(
        school_id,
        teacher_id
      );

    res.json({
      success: true,
      message: "Attendance fetched successfully",
      data,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}
