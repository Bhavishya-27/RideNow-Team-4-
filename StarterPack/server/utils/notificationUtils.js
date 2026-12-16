import Notification from '../models/Notification.js';

// Helper to create an in-app notification safely without breaking main flows
export const sendNotification = async ({ userId, title, message, type = 'system', relatedId = null }) => {
  if (!userId) return null;
  try {
    return await Notification.create({
      user: userId,
      title,
      message,
      type,
      relatedId: relatedId ? String(relatedId) : null
    });
  } catch (err) {
    console.error('Notification creation error:', err.message);
    return null;
  }
};
