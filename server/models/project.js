import mongoose from "mongoose";

const feedbackSchema = new mongoose.Schema(
   {
        supervisorId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },

        type: {
          type: String,
          enum: ["positive", "negative", "general"],
          default: "general",
        },

        title: {
          type: String,
          required: true,
        },

        message: {
          type: String,
          required: true,
          maxlength: [
            1000,
            "Feedback message can`t be more than 1000 character",
          ],
        },

        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
      {timestamps: true }
);

const projectSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Student ID is required"],
    },
    supervisor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    title: {
      type: String,
      required: [true, "Project title is Required"],
      trim: true,
      maxlength: [200, "Title  canot be more than 200 character"],
    },
    description: {
      type: String,
      required: [true, "Project description is required"],
      trim: true,
      maxlength: [2000, "Description can`t be more than 2000 character"],
    },
    status: {
      type: String,
      default: "pending",
      enum: ["pending", "approved", "rejected", "completed"],
    },
    files: [
      {
        fileType: {
          type: String,
          required: true,
        },
        fileUrl: {
          type: String,
          required: true,
        },
        originalName: {
          type: String,
          required: true,
        },
        uploadedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    feedback: [ feedbackSchema ],
    deadline: {
        type: Date,
    },
  },
  {
    timestamps: true,
  },
);

projectSchema.index({ student: 1});
projectSchema.index({ supervisor: 1});
projectSchema.index({ status: 1});


export const Project = 
mongoose.model.Project || mongoose.model("Project", projectSchema);
