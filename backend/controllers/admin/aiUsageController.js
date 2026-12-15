import MonthlyUsage from '../../models/MonthlyUsage.js';
import User from '../../models/User.js';
import Content from '../../models/Content.js';
import Competitor from '../../models/Competitor.js';

export const getAIUsage = async (req, res) => {
  try {
    const { page = 1, limit = 20, userId, planId, year, month } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const filter = {};
    if (userId) filter.userId = userId;
    if (year) filter.year = parseInt(year);
    if (month) filter.month = parseInt(month);

    const [usage, total] = await Promise.all([
      MonthlyUsage.find(filter)
        .populate('userId', 'name email plan role')
        .sort({ year: -1, month: -1, createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      MonthlyUsage.countDocuments(filter),
    ]);

    const totals = await MonthlyUsage.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          content: { $sum: '$aiContentGenerations' },
          images: { $sum: '$aiImageGenerations' },
          competitors: { $sum: '$competitorAnalyses' },
          posts: { $sum: '$scheduledPosts' },
        },
      },
    ]);

    res.json({
      usage,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
      totals: totals[0] || { content: 0, images: 0, competitors: 0, posts: 0 },
    });
  } catch (error) {
    console.error('[Admin AI Usage] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const getUserAIUsage = async (req, res) => {
  try {
    const { userId } = req.params;
    const { year, month } = req.query;

    const filter = { userId };
    if (year) filter.year = parseInt(year);
    if (month) filter.month = parseInt(month);

    const usage = await MonthlyUsage.find(filter).sort({ year: -1, month: -1 }).lean();
    const user = await User.findById(userId).select('name email plan role').lean();

    res.json({ user, usage });
  } catch (error) {
    console.error('[Admin User AI Usage] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const getAIUsageStats = async (req, res) => {
  try {
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    const [
      totalContent,
      totalImages,
      totalCompetitorAnalyses,
      totalScheduledPosts,
      monthlyContent,
      monthlyImages,
      topUsers,
    ] = await Promise.all([
      MonthlyUsage.aggregate([{ $group: { _id: null, total: { $sum: '$aiContentGenerations' } } }]).then(r => r[0]?.total || 0),
      MonthlyUsage.aggregate([{ $group: { _id: null, total: { $sum: '$aiImageGenerations' } } }]).then(r => r[0]?.total || 0),
      MonthlyUsage.aggregate([{ $group: { _id: null, total: { $sum: '$competitorAnalyses' } } }]).then(r => r[0]?.total || 0),
      MonthlyUsage.aggregate([{ $group: { _id: null, total: { $sum: '$scheduledPosts' } } }]).then(r => r[0]?.total || 0),
      MonthlyUsage.aggregate([{ $match: { year: currentYear, month: currentMonth } }, { $group: { _id: null, total: { $sum: '$aiContentGenerations' } } }]).then(r => r[0]?.total || 0),
      MonthlyUsage.aggregate([{ $match: { year: currentYear, month: currentMonth } }, { $group: { _id: null, total: { $sum: '$aiImageGenerations' } } }]).then(r => r[0]?.total || 0),
      MonthlyUsage.aggregate([
        { $group: { _id: '$userId', total: { $sum: '$aiContentGenerations' } } },
        { $sort: { total: -1 } },
        { $limit: 10 },
        { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
        { $unwind: '$user' },
        { $project: { userId: '$_id', name: '$user.name', email: '$user.email', plan: '$user.plan', total: 1 } },
      ]),
    ]);

    res.json({
      totalContent,
      totalImages,
      totalCompetitorAnalyses,
      totalScheduledPosts,
      monthlyContent,
      monthlyImages,
      topUsers,
    });
  } catch (error) {
    console.error('[Admin AI Usage Stats] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};
