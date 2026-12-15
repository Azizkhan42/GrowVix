import User from '../../models/User.js';
import UserSubscription from '../../models/UserSubscription.js';
import Content from '../../models/Content.js';
import ScheduledPost from '../../models/ScheduledPost.js';
import BusinessProfile from '../../models/BusinessProfile.js';
import MonthlyUsage from '../../models/MonthlyUsage.js';

export const getAnalytics = async (req, res) => {
  try {
    const { range = '30d' } = req.query;
    const now = new Date();
    let startDate;

    switch (range) {
      case '7d': startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000); break;
      case '30d': startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); break;
      case '90d': startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000); break;
      case '1y': startDate = new Date(now.getFullYear(), 0, 1); break;
      default: startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    const [
      totalUsers,
      newUsers,
      activeUsers,
      totalSubscriptions,
      activeSubscriptions,
      totalRevenue,
      totalContent,
      totalPublished,
      totalBusinessProfiles,
      totalScheduledPosts,
      userGrowth,
      subscriptionGrowth,
      revenueByPlan,
      aiUsageByMonth,
      publishingByMonth,
    ] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ createdAt: { $gte: startDate } }),
      User.countDocuments({ role: 'user', isActive: { $ne: false } }),
      UserSubscription.countDocuments({}),
      UserSubscription.countDocuments({ status: 'active' }),
      UserSubscription.aggregate([
        { $match: { status: 'active', isPaid: true } },
        { $group: { _id: null, total: { $sum: '$monthlyAmount' } } },
      ]).then(r => r[0]?.total || 0),
      Content.countDocuments({}),
      ScheduledPost.countDocuments({ status: 'published' }),
      BusinessProfile.countDocuments({}),
      ScheduledPost.countDocuments({}),
      User.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      UserSubscription.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      UserSubscription.aggregate([
        { $match: { status: 'active', isPaid: true } },
        { $group: { _id: '$planId', total: { $sum: '$monthlyAmount' }, count: { $sum: 1 } } },
      ]),
      MonthlyUsage.aggregate([
        { $match: { year: now.getFullYear() } },
        { $group: { _id: '$month', content: { $sum: '$aiContentGenerations' }, images: { $sum: '$aiImageGenerations' } } },
        { $sort: { _id: 1 } },
      ]),
      ScheduledPost.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, published: { $sum: { $cond: [{ $eq: ['$status', 'published'] }, 1, 0] } }, total: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
    ]);

    res.json({
      range,
      stats: {
        totalUsers,
        newUsers,
        activeUsers,
        totalSubscriptions,
        activeSubscriptions,
        totalRevenue,
        totalContent,
        totalPublished,
        totalBusinessProfiles,
        totalScheduledPosts,
      },
      charts: {
        userGrowth,
        subscriptionGrowth,
        revenueByPlan,
        aiUsageByMonth,
        publishingByMonth,
      },
    });
  } catch (error) {
    console.error('[Admin Analytics] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const exportReport = async (req, res) => {
  try {
    const { type, range = '30d' } = req.query;
    res.json({ message: 'Export not implemented - CSV export would be generated here', type, range });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
