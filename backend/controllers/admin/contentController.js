import Content from '../../models/Content.js';
import ScheduledPost from '../../models/ScheduledPost.js';
import User from '../../models/User.js';
import AdminAuditLog from '../../models/AdminAuditLog.js';
import { logAdminAction } from '../../middleware/adminMiddleware.js';

export const getContent = async (req, res) => {
  try {
    const { page = 1, limit = 20, status, platform, search } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const filter = {};
    if (status) filter.status = status;
    if (platform) filter.platform = platform;
    if (search) {
      filter.$or = [
        { caption: { $regex: search, $options: 'i' } },
        { topic: { $regex: search, $options: 'i' } },
      ];
    }

    const [content, total] = await Promise.all([
      Content.find(filter)
        .populate('userId', 'name email plan')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Content.countDocuments(filter),
    ]);

    res.json({
      content,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (error) {
    console.error('[Admin Content] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const getScheduledPosts = async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const filter = {};
    if (status) filter.status = status;

    const [posts, total] = await Promise.all([
      ScheduledPost.find(filter)
        .populate('userId', 'name email plan')
        .sort({ scheduledTime: 1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      ScheduledPost.countDocuments(filter),
    ]);

    res.json({
      scheduledPosts: posts,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (error) {
    console.error('[Admin Scheduled Posts] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const getContentStats = async (req, res) => {
  try {
    const [
      totalContent,
      draftContent,
      publishedContent,
      scheduledContent,
      failedPosts,
      contentByPlatform,
      contentByStatus,
    ] = await Promise.all([
      Content.countDocuments({}),
      Content.countDocuments({ status: 'draft' }),
      Content.countDocuments({ status: 'published' }),
      Content.countDocuments({ status: 'scheduled' }),
      ScheduledPost.countDocuments({ status: 'failed' }),
      Content.aggregate([{ $group: { _id: '$platform', count: { $sum: 1 } } }]),
      Content.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);

    res.json({
      totalContent,
      draftContent,
      publishedContent,
      scheduledContent,
      failedPosts,
      contentByPlatform,
      contentByStatus,
    });
  } catch (error) {
    console.error('[Admin Content Stats] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const deleteContent = async (req, res) => {
  try {
    const { contentId } = req.params;
    const content = await Content.findById(contentId);
    if (!content) return res.status(404).json({ message: 'Content not found' });

    await content.deleteOne();

    await logAdminAction(req.user.id, 'delete_content', 'Content', contentId, {
      platform: content.platform,
      topic: content.topic,
      ownerId: content.userId,
    }, true);

    res.json({ message: 'Content deleted' });
  } catch (error) {
    console.error('[Admin Delete Content] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};
