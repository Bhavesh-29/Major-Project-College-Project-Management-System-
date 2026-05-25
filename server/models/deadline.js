import mongoose from "mongoose";

const deadlineSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Deadline  name/title is required"],
      maxlength: [100, "Feedback message can`t be more than 100 character"],
    },

    dueDate: {
      type: Date,
      required: [true, "Due date is required"],
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Created By is required"],
    },

    Project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      deafault: "null",
    },
  },

  {
    timestamps: true,
  },
);

deadlineSchema.index({ dueDate: 1 });
deadlineSchema.index({ project: 1 });
deadlineSchema.index({ createdBy: 1 });

export const Deadline =
  mongoose.model.Deadline || mongoose.model("Deadline", deadlineSchema);
