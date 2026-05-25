import { asyncHandler } from "../middlewares/asyncHandler.js";
import ErrorHandler from "../middlewares/error.js";
import { User } from "../models/user.js";
import { Project } from "../models/project.js";
import { SupervisorRequest } from "../models/supervisorRequest.js";
import * as userServices from "../services/userServices.js";
import * as projectServices from "../services/projectServices.js";

export const createStudent = asyncHandler(async (req, res, next) => {
  const { name, email, password, department } = req.body;
  if (!name || !email || !password || !department) {
    return next(new ErrorHandler("Please provide all required feild", 400));
  }
  const user = await userServices.createUser({
    name,
    email,
    password,
    department,
    role: "Student",
  });
  res.status(201).json({
    success: true,
    message: "Student created successfully",
    data: { user },
  });
});

export const updateStudent = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const updateData = { ...req.body };
  delete updateData.role;

  // Handle department field variations
  if (updateData.dapartment) {
    updateData.department = updateData.dapartment;
    delete updateData.dapartment;
  }
  if (updateData.Deparment) {
    updateData.department = updateData.Deparment;
    delete updateData.Deparment;
  }

  const user = await userServices.updateUser(id, updateData);
  if (!user) {
    return next(new ErrorHandler("Student not found", 404));
  }
  res.status(200).json({
    success: true,
    message: "Student updated successfully",
    data: { user },
  });
});

export const deleteStudent = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const user = await userServices.getUserById(id);
  if (!user) {
    return next(new ErrorHandler("Student not found", 404));
  }

  if (user.role !== "Student") {
    return next(new ErrorHandler("User is not a student", 404));
  }
  await userServices.deleteUser(id);
  res.status(200).json({
    success: true,
    message: "Student deleted successfully",
  });
});

export const createTeacher = asyncHandler(async (req, res, next) => {
  const {
    name,
    email,
    password,
    department,
    maxStudent,
    maxStudents,
    experties,
  } = req.body;

  // Use maxStudent if provided, fallback to maxStudents
  const maxStudentValue = maxStudent || maxStudents || 10;

  if (!name || !email || !password || !department || !experties) {
    return next(new ErrorHandler("Please provide all required feild", 400));
  }

  const expertise = Array.isArray(experties)
    ? experties
    : typeof experties === "string" && experties.trim() !== ""
      ? [experties.trim()]
      : [];

  const user = await userServices.createUser({
    name,
    email,
    password,
    department,
    maxStudent: parseInt(maxStudentValue, 10),
    expertise,
    role: "Teacher",
  });
  res.status(201).json({
    success: true,
    message: "Teacher created successfully",
    data: { user },
  });
});

export const updateTeacher = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const updateData = { ...req.body };
  delete updateData.role;

  // Handle department field variations
  if (updateData.dapartment) {
    updateData.department = updateData.dapartment;
    delete updateData.dapartment;
  }
  if (updateData.Deparment) {
    updateData.department = updateData.Deparment;
    delete updateData.Deparment;
  }

  // Handle expertise field
  if (updateData.experties) {
    updateData.expertise = Array.isArray(updateData.experties)
      ? updateData.experties
      : typeof updateData.experties === "string" &&
          updateData.experties.trim() !== ""
        ? [updateData.experties.trim()]
        : [];
    delete updateData.experties;
  }

  // Handle maxStudent field - ensure it's a number
  if (updateData.maxStudent) {
    updateData.maxStudent = parseInt(updateData.maxStudent, 10);
  }

  const user = await userServices.updateUser(id, updateData);
  if (!user) {
    return next(new ErrorHandler("Teacher not found", 404));
  }
  res.status(200).json({
    success: true,
    message: "Teacher updated successfully",
    data: { user },
  });
});

export const deleteTeacher = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const user = await userServices.getUserById(id);
  if (!user) {
    return next(new ErrorHandler("Teacher not found", 404));
  }

  if (user.role !== "Teacher") {
    return next(new ErrorHandler("User is not a teacher", 404));
  }
  await userServices.deleteUser(id);
  res.status(200).json({
    success: true,
    message: "Teacher deleted successfully",
  });
});

export const getAllUsers = asyncHandler(async (req, res, next) => {
  const users = await userServices.getAllUsers();
  res.status(200).json({
    success: true,
    message: "Users fetch successfully",
    data: { users },
  });
});

export const getAllProjects = asyncHandler(async (req, res, next) => {
  const projects = await projectServices.getAllProjects();
  res.status(200).json({
    success: true,
    message: "Projects fetched successfully",
    data: { projects },
  });
});
export const getDashboardStats = asyncHandler(async (req, res, next) => {
  const [
    totalStudent,
    totalTeacher,
    totalProjects,
    pendingRequests,
    completedProjects,
    pendingProjects,
  ] = await Promise.all([
    User.countDocuments({ role: "Student" }),
    User.countDocuments({ role: "Teacher" }),
    Project.countDocuments(),
    SupervisorRequest.countDocuments({ status: "pending" }),
    Project.countDocuments({ status: "completed" }),
    Project.countDocuments({ status: "pending" }),
  ]);
  res.status(200).json({
    success: true,
    message: "Admin Dashboard stats fetched",
    data: {
      stats: {
        totalStudent,
        totalTeacher,
        totalProjects,
        pendingRequests,
        completedProjects,
        pendingProjects,
      },
    },
  });
});

export const assignSupervisor = asyncHandler(async (req, res, next) => {
  const { studentId, supervisorId } = req.body;

  if (!studentId || !supervisorId) {
    return next(
      new ErrorHandler("Student ID and Supervisor ID are required", 400),
    );
  }

  const project = await Project.findOne({ student: studentId });

  if (!project) {
    return next(new ErrorHandler("Project not found", 404));
  }
  if (project.supervisor !== null) {
    return next(new ErrorHandler("Supervisor already assigned", 400));
  }

  if (project.status !== "approved") {
    return next(new ErrorHandler("Project not approved yet", 400));
  } else if (project.status === "pending" || project.status === "rejected") {
    return next(
      new ErrorHandler("Project is in pending state or rejected", 400),
    );
  }

  const { student, supervisor } = await userServices.assignSupervisorDirectly(
    studentId,
    supervisorId,
  );

  project.supervisor = supervisorId;
  await project.save();

  await notificationServices.notifyUser(
    studentId,
    `You have been assigned a supervisor ${supervisor.name}`,
    "approval",
    "/students/status",
    "low",
  );

  await notificationServices.notifyUser(
    supervisorId,
    `The student ${student.name} has been officially to you for FYP supervision.`,
    "general",
    "/teacher/status",
    "low",
  );

  res.status(200).json({
    success: true,
    message: "Supervisor assignd",
    data: { student, supervisor },
  });
});
