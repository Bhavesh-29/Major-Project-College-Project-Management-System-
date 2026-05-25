import { Notification } from "../models/notification.js";

export const createNotification = async (notificationData) => {
  const notification = new Notification(notificationData);
  return await notification.save();
};

export const notifyUser = async (
  userId,
  message,
  type = "general",
  link = null,
  priority = "low",
) => {
  return await createNotification({
    user: userId,
    message,
    type,
    link,
    priority,
  });
};

export const markAsRead = async (notificationId, userId) => {
  return await Notification.findOneAndUpdate(
    { _id: notificationId, user: userId },
    { isRead: true },
    { returnDocument: "after" },
  );
};

export const markAllAsRead = async (userId) => {
  return await Notification.updateMany(
    { isRead: false, user: userId },
    { isRead: true },
  );
};

export const deleteNotification = async (notificationId, userId) => {
  return await Notification.findOneAndDelete(
    { user: userId, _id: notificationId },
  );
};
