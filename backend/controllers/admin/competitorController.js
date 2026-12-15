import Competitor from '../../models/Competitor.js';
import CompetitorAnalysis from '../../models/CompetitorAnalysis.js';
import User from '../../models/User.js';

export const getCompetitors = async (req, res) => {
  try {
    const { page = 1, limit = 20, search, status } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const filter = {};
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { industry: { $regex: search, $options: 'i' } },
        { website: { $regex: search, $options: 'i' } },
      ];
    }
    if (status) filter.status = status;

    const [competitors, total] = await Promise.all([
      Competitor.find(filter)
        .populate('userId', 'name email plan')
        .sort({ addedAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Competitor.countDocuments(filter),
    ]);

    res.json({
      competitors,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (error) {
    console.error('[Admin Competitors] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const getCompetitorAnalyses = async (req, res) => {
  try {
    const { page = 1, limit = 20, userId, analysisType } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const filter = {};
    if (userId) filter.userId = userId;
    if (analysisType) filter.analysisType = analysisType;

    const [analyses, total] = await Promise.all([
      CompetitorAnalysis.find(filter)
        .populate('userId', 'name email plan')
        .populate('competitorId', 'name industry website')
        .sort({ calculatedAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      CompetitorAnalysis.countDocuments(filter),
    ]);

    res.json({
      analyses,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (error) {
    console.error('[Admin Competitor Analyses] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const getCompetitorStats = async (req, res) => {
  try {
    const [
      totalCompetitors,
      totalAnalyses,
      activeCompetitors,
      analysesByType,
      topUsers,
    ] = await Promise.all([
      Competitor.countDocuments({}),
      CompetitorAnalysis.countDocuments({}),
      Competitor.countDocuments({ status: 'Active' }),
      CompetitorAnalysis.aggregate([{ $group: { _id: '$analysisType', count: { $sum: 1 } } }]),
      Competitor.aggregate([
        { $group: { _id: '$userId', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
        { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
        { $unwind: '$user' },
        { $project: { userId: '$_id', name: '$user.name', email: '$user.email', count: 1 } },
      ]),
    ]);

    res.json({
      totalCompetitors,
      totalAnalyses,
      activeCompetitors,
      analysesByType,
      topUsers,
    });
  } catch (error) {
    console.error('[Admin Competitor Stats] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};
