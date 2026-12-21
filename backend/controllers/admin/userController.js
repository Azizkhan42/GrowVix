import mongoose from 'mongoose';
import User from '../../models/User.js';
import UserSubscription from '../../models/UserSubscription.js';
import BusinessProfile from '../../models/BusinessProfile.js';
import MonthlyUsage from '../../models/MonthlyUsage.js';
import SocialAccount from '../../models/SocialAccount.js';
import Competitor from '../../models/Competitor.js';
import Content from '../../models/Content.js';
import ScheduledPost from '../../models/ScheduledPost.js';
import AdminAuditLog from '../../models/AdminAuditLog.js';
import { logAdminAction } from '../../middleware/adminMiddleware.js';

export const getUsers = async (req, res) => {
  try {
    const { page = 1, limit = 20, search, role, status, plan } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const filter = {};
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }
    if (role) filter.role = role;
    if (plan) filter.plan = plan;
    if (status === 'suspended') filter.isActive = false;
    else if (status === 'active') filter.isActive = { $ne: false };

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      User.countDocuments(filter),
    ]);

    const userIds = users.map(u => u._id);
    const [subscriptions, profiles, usage] = await Promise.all([
      UserSubscription.find({ userId: { $in: userIds } }).lean(),
      BusinessProfile.find({ userId: { $in: userIds } }).lean(),
      MonthlyUsage.find({ userId: { $in: userIds } }).lean(),
    ]);

    const subMap = {};
    subscriptions.forEach(s => { subMap[s.userId.toString()] = s; });
    const profileMap = {};
    profiles.forEach(p => { profileMap[p.userId.toString()] = p; });
    const usageMap = {};
    usage.forEach(u => { usageMap[u.userId.toString()] = u; });

    const enriched = users.map(u => ({
      ...u,
      subscription: subMap[u._id.toString()] || null,
      businessProfile: profileMap[u._id.toString()] || null,
      monthlyUsage: usageMap[u._id.toString()] || null,
    }));

    res.json({
      users: enriched,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (error) {
    console.error('[Admin Users] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const getUserDetails = async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await User.findById(userId).select('-password').lean();
    if (!user) return res.status(404).json({ message: 'User not found' });

    const [subscription, profile, usage, content, scheduledPosts, socialAccounts, competitors] =
      await Promise.all([
        UserSubscription.findOne({ userId }).lean(),
        BusinessProfile.findOne({ userId }).lean(),
        MonthlyUsage.find({ userId }).sort({ year: -1, month: -1 }).limit(6).lean(),
        Content.find({ userId }).sort({ createdAt: -1 }).limit(10).lean(),
        ScheduledPost.find({ userId }).sort({ createdAt: -1 }).limit(10).lean(),
        SocialAccount.find({ userId }).lean(),
        Competitor.find({ userId }).lean(),
      ]);

    res.json({
      user,
      subscription,
      businessProfile: profile || null,
      usageHistory: usage,
      recentContent: content,
      scheduledPosts,
      socialAccounts,
      competitors,
    });
  } catch (error) {
    console.error('[Admin User Details] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const toggleUserStatus = async (req, res) => {
  try {
    const { userId } = req.params;
    const { action } = req.body;

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role === 'admin') {
      return res.status(403).json({ message: 'Cannot modify administrator accounts' });
    }

    if (action === 'suspend') {
      user.isActive = false;
      await user.save();
      await logAdminAction(req.user.id, 'suspend_user', 'User', user._id, { targetEmail: user.email }, true);
      return res.json({ message: 'Account suspended', user: { id: user._id, name: user.name, email: user.email, isActive: false } });
    }

    if (action === 'activate') {
      user.isActive = true;
      await user.save();
      await logAdminAction(req.user.id, 'activate_user', 'User', user._id, { targetEmail: user.email }, true);
      return res.json({ message: 'Account activated', user: { id: user._id, name: user.name, email: user.email, isActive: true } });
    }

    return res.status(400).json({ message: 'Invalid action' });
  } catch (error) {
    console.error('[Admin Toggle User] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role === 'admin') {
      return res.status(403).json({ message: 'Cannot delete administrator accounts' });
    }

    const userObjectId = new mongoose.Types.ObjectId(userId);

    await UserSubscription.deleteMany({ userId: userObjectId });
    await BusinessProfile.deleteOne({ userId: userObjectId });
    await MonthlyUsage.deleteMany({ userId: userObjectId });
    await SocialAccount.deleteMany({ userId: userObjectId });
    await Competitor.deleteMany({ userId: userObjectId });
    await Content.deleteMany({ userId: userObjectId });
    await ScheduledPost.deleteMany({ userId: userObjectId });
    await user.deleteOne();

    await logAdminAction(req.user.id, 'delete_user', 'User', user._id, { targetEmail: user.email, targetName: user.name }, true);
    res.json({ message: 'Account and associated data deleted' });
  } catch (error) {
    console.error('[Admin Delete User] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const changeUserRole = async (req, res) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role === 'admin' && role === 'user') {
      return res.status(403).json({ message: 'Cannot demote administrator accounts' });
    }

    const previousRole = user.role;
    user.role = role;
    await user.save();

    await logAdminAction(req.user.id, 'change_role', 'User', user._id, {
      targetEmail: user.email,
      previousRole,
      newRole: role,
    }, true);

    res.json({ message: `Role changed to ${role}`, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    console.error('[Admin Change Role] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};
