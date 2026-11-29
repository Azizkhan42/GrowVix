import Notification from '../models/Notification.js';

export const createNotification = async ({
  userId,
  title,
  message,
  type,
  link = '',
  metadata = {},
}) => {
  try {
    const notification = await Notification.create({
      userId,
      title,
      message,
      type,
      link,
      metadata,
    });
    return notification;
  } catch (error) {
    console.error('[Notification] Create error:', error.message);
    return null;
  }
};

export default { createNotification };
