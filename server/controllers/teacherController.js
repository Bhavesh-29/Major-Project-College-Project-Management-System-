import { asyncHandler } from "../middlewares/asyncHandler.js";
import ErrorHandler from "../middlewares/error.js";
import { User } from "../models/user.js";
import * as userServices from "../services/userServices.js";
import * as projectService from "../services/projectServices.js";
import * as requestService from "../services/requestServices.js";
import * as notificationService from "../services/notificationServices.js";
import * as fileServices from "../services/fileServices.js";
import { Project } from "../models/project.js";
import { Notification } from "../models/notification.js";
import { SupervisorRequest } from "../models/supervisorRequest.js";
import { sendEmail } from "../services/emailService.js";
import {
  generateRequestAcceptTemplate,
  generateRequestRejectTemplate,
} from "../utils/emailtemplate.js";

export const getTeacherDashboardStats = asyncHandler(async (req, res, next) => {
  const teacherId = req.user._id;

  const totalPendingRequests = await SupervisorRequest.countDocuments({
    supervisor: teacherId,
    status: "pending",
  });
  const completedProjects = await Project.countDocuments({
    supervisor: teacherId,
    status: "completed",
  });
  const recentNotifications = await Notification.find({
    user: teacherId,
  })
    .sort({ createdAt: -1 })
    .limit(5);

  const dashboardStats = {
    totalPendingRequests,
    completedProjects,
    recentNotifications,
  };

  res.status(200).json({
    success: true,
    message: "Dashboard stats fetched for teacher successfully",
    data: { dashboardStats },
  });
});

export const getRequests = asyncHandler(async (req, res, next) => {
  const { supervisor } = req.query;

  const filters = {};
  // Prefer explicit supervisor query if provided (for admin/debug),
  // otherwise use authenticated teacher id so teacher always sees their requests.
  if (supervisor) {
    filters.supervisor = supervisor;
  } else if (req.user && req.user._id) {
    filters.supervisor = req.user._id;
  }

  console.log(
    "[teacherController.getRequests] user:",
    req.user ? { id: req.user._id, role: req.user.role } : null,
    "filters:",
    filters,
  );
  const { requests, total } = await requestService.getAllRequests(filters);
  console.log(
    "[teacherController.getRequests] returned requests:",
    requests ? requests.length : 0,
    "total:",
    total,
  );

  const updatedRequests = await Promise.all(
    requests.map(async (reqObj) => {
      const requestObj = reqObj.toObject ? reqObj.toObject() : reqObj;

      if (requestObj?.student?._id) {
        const latestProject = await Project.findOne({
          student: requestObj.student._id,
        })
          .sort({ createdAt: -1 })
          .lean();

        return { ...requestObj, latestProject };
      }
      return requestObj;
    }),
  );

  res.status(200).json({
    success: true,
    message: "Requests fetched successfully",
    data: {
      requests: updatedRequests,
      total,
    },
  });
});

export const acceptRequest = asyncHandler(async (req, res, next) => {
  const { requestId } = req.params;
  const teacherId = req.user._id;

  const request = await requestService.acceptRequest(requestId, teacherId);
  if (!request) return next(new ErrorHandler("Request not found", 404));

  await notificationService.notifyUser(
    request.student._id,
    `Your supervisor request has been accepted by ${req.user.name}`,
    "approval",
    "/students/status",
    "low",
  );
  const student = await User.findById(request.student._id);
  const studentEmail = student.email;
  const message = generateRequestAcceptTemplate(req.user.name);
  await sendEmail({
    to: studentEmail,
    subject: "FYP SYSTEM - ✅ Your Supervisor Request Has Been Accepted",
    message,
  });

  res.status(200).json({
    success: true,
    message: "Request accepted successfully",
    data: { request },
  });
});

export const rejectRequest = asyncHandler(async (req, res, next) => {
  const { requestId } = req.params;
  const teacherId = req.user._id;

  const request = await requestService.rejectRequest(requestId, teacherId);
  if (!request) return next(new ErrorHandler("Request not found", 404));

  await notificationService.notifyUser(
    request.student._id,
    `Your supervisor request has been rejected by ${req.user.name}`,
    "approval",
    "/students/status",
    "high",
  );

  const student = await User.findById(request.student._id);
  const studentEmail = student.email;
  const message = generateRequestRejectTemplate(req.user.name);
  await sendEmail({
    to: studentEmail,
    subject: "FYP SYSTEM - ❌ Your Supervisor Request Has Been Rejected",
    message,
  });

  res.status(200).json({
    success: true,
    message: "Request rejected successfully",
    data: { request },
  });
});

export const getAssignedStudents = asyncHandler(async (req, res, next) => {
  const teacherId = req.user._id;
  const students = await User.find({ guide: teacherId })
    .populate("project")
    .sort({ createdAt: -1 });

  const total = await User.countDocuments({ guide: teacherId });

  res.status(200).json({
    success: true,
    data: {
      students,
      total,
    },
  });
});

export const markComplete = asyncHandler(async (req, res, next) => {
  const { projectId } = req.params;
  const teacherId = req.user._id;

  const project = await projectServices.getProjectById(projectId);

  if (!project) return next(new ErrorHandler("Project not found", 404));
  if (project.supervisor._id.toString() !== teacherId.toString()) {
    return next(new ErrorHandler("Not authorized to mark complete", 403));
  }

  const updatedProject = await projectServices.markComplete(projectId);

  await notificationServices.notifyUser(
    project.student._id,
    `Your project has been marked as completed by your supervisor (${req.user.name})`,
    "general",
    "/students/status",
    "low",
  );

  res.status(200).json({
    success: true,
    data: {
      project: updatedProject,
    },
    message: "Project marked as completed",
  });
});

export const addFeedback = asyncHandler(async (req, res, next) => {
  const { projectId } = req.params;
  const teacherId = req.user._id;
  const { message, title, type } = req.body;

  const project = await projectServices.getProjectById(projectId);
  if (!project) return next(new ErrorHandler("Project not found", 404));
  if (project.supervisor._id.toString() !== teacherId.toString()) {
    return next(new ErrorHandler("Not authorized to mark complete", 403));
  }
  if (!message || !title)
    return next(
      new ErrorHandler("Feedback title and message are reqiured", 400),
    );

  const { project: updatedProject, latestProject } =
    await projectServices.addFeedback(
      projectId,
      teacherId,
      message,
      title,
      type,
    );

  await notificationServices.notifyUser(
    project.student._id,
    `New feedback from your supervisor (${req.user.name})`,
    "feedback",
    "/students/feedback",
    type === "postitive" ? "low" : type === "negative" ? "high" : "low",
  );

  res.status(200).json({
    success: true,
    message: "Feedback posted successfully",
    data: { project: updatedProject , feedback: latestFeedback},
  });
});
