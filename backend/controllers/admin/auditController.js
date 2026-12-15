import AdminAuditLog from '../../models/AdminAuditLog.js';
import User from '../../models/User.js';

export const getAuditLogs = async (req, res) => {
  try {
    const { page = 1, limit = 50, action, adminId, startDate, endDate } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const filter = {};
    if (action) filter.action = action;
    if (adminId) filter.adminId = adminId;
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const [logs, total] = await Promise.all([
      AdminAuditLog.find(filter)
        .populate('adminId', 'name email role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      AdminAuditLog.countDocuments(filter),
    ]);

    res.json({
      logs,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (error) {
    console.error('[Admin Audit Logs] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const getAuditStats = async (req, res) => {
  try {
    const [
      totalLogs,
      logsByAction,
      logsByAdmin,
      recentFailedActions,
    ] = await Promise.all([
      AdminAuditLog.countDocuments({}),
      AdminAuditLog.aggregate([{ $group: { _id: '$action', count: { $sum: 1 } } }]),
      AdminAuditLog.aggregate([
        { $group: { _id: '$adminId', count: { $sum: 1 } } },
        { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'admin' } },
        { $unwind: '$admin' },
        { $project: { adminId: '$_id', name: '$admin.name', email: '$admin.email', count: 1 } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
      AdminAuditLog.find({ success: false }).sort({ createdAt: -1 }).limit(10).populate('adminId', 'name email').lean(),
    ]);

    res.json({
      totalLogs,
      logsByAction,
      logsByAdmin,
      recentFailedActions,
    });
  } catch (error) {
    console.error('[Admin Audit Stats] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};
