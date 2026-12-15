import Notification from '../../models/Notification.js';
import User from '../../models/User.js';
import AdminAuditLog from '../../models/AdminAuditLog.js';
import { logAdminAction } from '../../middleware/adminMiddleware.js';

export const getAnnouncements = async (req, res) => {
  try {
    const { page = 1, limit = 20, active } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const filter = {};
    if (active !== undefined) filter.isActive = active === 'true';

    const [announcements, total] = await Promise.all([
      Notification.find({ type: 'platform_announcement', ...filter })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Notification.countDocuments({ type: 'platform_announcement', ...filter }),
    ]);

    res.json({
      announcements,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (error) {
    console.error('[Admin Announcements] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const createAnnouncement = async (req, res) => {
  try {
    const { title, message, targetPlan, targetRole, isActive, scheduledFor } = req.body;

    if (!title || !message) {
      return res.status(400).json({ message: 'Title and message are required' });
    }

    const announcement = await Notification.create({
      userId: null,
      title,
      message,
      type: 'platform_announcement',
      isRead: false,
      link: '',
      metadata: { targetPlan, targetRole, isActive: isActive !== false, scheduledFor: scheduledFor || null },
    });

    await logAdminAction(req.user.id, 'create_announcement', 'Notification', announcement._id, {
      title,
      targetPlan,
      targetRole,
    }, true);

    res.status(201).json({ message: 'Announcement created', announcement });
  } catch (error) {
    console.error('[Admin Create Announcement] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const updateAnnouncement = async (req, res) => {
  try {
    const { announcementId } = req.params;
    const { title, message, isActive, targetPlan, targetRole } = req.body;

    const announcement = await Notification.findById(announcementId);
    if (!announcement) return res.status(404).json({ message: 'Announcement not found' });

    if (title) announcement.title = title;
    if (message) announcement.message = message;
    if (isActive !== undefined) announcement.isActive = isActive;
    if (targetPlan) announcement.metadata.targetPlan = targetPlan;
    if (targetRole) announcement.metadata.targetRole = targetRole;

    await announcement.save();

    await logAdminAction(req.user.id, 'update_announcement', 'Notification', announcementId, {
      title,
      isActive,
    }, true);

    res.json({ message: 'Announcement updated', announcement });
  } catch (error) {
    console.error('[Admin Update Announcement] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const deleteAnnouncement = async (req, res) => {
  try {
    const { announcementId } = req.params;
    const announcement = await Notification.findById(announcementId);
    if (!announcement) return res.status(404).json({ message: 'Announcement not found' });

    await announcement.deleteOne();

    await logAdminAction(req.user.id, 'delete_announcement', 'Notification', announcementId, {
      title: announcement.title,
    }, true);

    res.json({ message: 'Announcement deleted' });
  } catch (error) {
    console.error('[Admin Delete Announcement] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};
