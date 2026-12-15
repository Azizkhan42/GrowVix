import SocialAccount from '../../models/SocialAccount.js';
import User from '../../models/User.js';

export const getSocialAccounts = async (req, res) => {
  try {
    const { page = 1, limit = 20, platform, isConnected } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const filter = {};
    if (platform) filter.platform = platform;
    if (isConnected !== undefined) filter.isConnected = isConnected === 'true';

    const [accounts, total] = await Promise.all([
      SocialAccount.find(filter)
        .populate('userId', 'name email plan')
        .sort({ connectedAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      SocialAccount.countDocuments(filter),
    ]);

    res.json({
      socialAccounts: accounts,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (error) {
    console.error('[Admin Social Accounts] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const getSocialAccountStats = async (req, res) => {
  try {
    const [
      totalConnections,
      connectionsByPlatform,
      connectedCount,
      disconnectedCount,
    ] = await Promise.all([
      SocialAccount.countDocuments({}),
      SocialAccount.aggregate([{ $group: { _id: '$platform', count: { $sum: 1 } } }]),
      SocialAccount.countDocuments({ isConnected: true }),
      SocialAccount.countDocuments({ isConnected: false }),
    ]);

    res.json({
      totalConnections,
      connectedCount,
      disconnectedCount,
      connectionsByPlatform,
    });
  } catch (error) {
    console.error('[Admin Social Stats] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const disconnectSocialAccount = async (req, res) => {
  try {
    const { accountId } = req.params;
    const account = await SocialAccount.findById(accountId);
    if (!account) return res.status(404).json({ message: 'Social account not found' });

    await account.deleteOne();

    res.json({ message: 'Social account disconnected' });
  } catch (error) {
    console.error('[Admin Disconnect Social] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};
