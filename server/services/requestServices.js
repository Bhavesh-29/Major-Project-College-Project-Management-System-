import { SupervisorRequest } from "../models/supervisorRequest.js";
import { Project } from "../models/project.js";
import { assignSupervisorDirectly } from "./userServices.js";

export const createRequest = async (requestData) => {
  const exisitingRequest = await SupervisorRequest.findOne({
    student: requestData.student,
    supervisor: requestData.supervisor,
    status: "pending",
  });

  if (exisitingRequest) {
    throw new Error(
      "You have already sent a request to this supervisor. Please wait for their response.",
    );
  }

  const request = await SupervisorRequest.create(requestData);
  return await request.save();
};

export const getAllRequests = async (filters) => {
  const requests = await SupervisorRequest.find(filters)
    .populate("student", "name email")
    .populate("supervisor", "name email")
    .sort({ createdAt: -1 });
  const total = await SupervisorRequest.countDocuments(filters);

  return { requests, total };
};

export const getRequestByStudent = async (studentId) => {
  return await SupervisorRequest.findOne({ student: studentId })
    .populate("supervisor", "name email department expertise")
    .sort({ createdAt: -1 });
};

export const acceptRequest = async (requestId, supervisorId) => {
  const request = await SupervisorRequest.findById(requestId)
    .populate("student", "name email guide project")
    .populate("supervisor", "name email assignedStudents maxStudent");

  if (!request) throw new Error("Request not found");

  if (request.supervisor._id.toString() !== supervisorId.toString()) {
    throw new Error("Not authorized to accept this request");
  }

  if (request.status !== "pending") {
    throw new Error("Request has already been processed");
  }

  if (request.student?.guide) {
    throw new Error("Student already has a guide assigned");
  }

  const { student, supervisor } = await assignSupervisorDirectly(
    request.student._id,
    supervisorId,
  );

  const project = await Project.findOne({ student: student._id }).sort({
    createdAt: -1,
  });

  if (project) {
    project.supervisor = supervisorId;
    await project.save();
  }

  request.status = "accepted";
  await request.save();

  // Ensure the returned request reflects the updated student guide.
  await request.populate("student", "name email guide project");
  await request.populate("supervisor", "name email assignedStudents maxStudent");

  return request;
};

export const rejectRequest = async (requestId, supervisorId) => {
  const request = await SupervisorRequest.findById(requestId)
    .populate("student", "name email")
    .populate("supervisor", "name email");

  if (!request) throw new Error("Request not found");

  if (request.supervisor._id.toString() !== supervisorId.toString()) {
    throw new Error("Not authorized to reject this request");
  }

  if (request.status !== "pending") {
    throw new Error("Request has already been processed");
  }

  request.status = "rejected";
  await request.save();

  return request;
};
