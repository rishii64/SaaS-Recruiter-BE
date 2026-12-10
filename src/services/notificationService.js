const { Notification } = require('../models');

const createNotification = async ({
  userId,
  title,
  message,
  type = 'info',
  link = null,
  metadata = {},
}) => {
  if (!userId) return null;
  try {
    return await Notification.create({
      user_id: userId,
      title,
      message,
      type,
      link,
      metadata,
    });
  } catch (err) {
    console.error('Notification error:', err.message);
    return null;
  }
};

module.exports = { createNotification };
