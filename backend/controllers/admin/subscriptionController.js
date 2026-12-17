import UserSubscription from '../../models/UserSubscription.js';
import User from '../../models/User.js';
import SubscriptionPlan from '../../models/SubscriptionPlan.js';
import {
  getPlanDefinition,
  ALL_PLANS,
  isPaidPlan,
} from '../../config/planDefinitions.js';
import AdminAuditLog from '../../models/AdminAuditLog.js';
import { logAdminAction } from '../../middleware/adminMiddleware.js';

const ADD_MONTHS = (date) => {
  const d = new Date(date);
  d.setMonth(d.getMonth() + 1);
  return d;
};

export const getAllSubscriptions = async (req, res) => {
  try {
    const { page = 1, limit = 20, status, planId, search } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const filter = {};
    if (status) filter.status = status;
    if (planId) filter.planId = planId;

    const subscriptions = await UserSubscription.find(filter)
      .populate('userId', 'name email plan role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const total = await UserSubscription.countDocuments(filter);

    res.json({
      subscriptions,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (error) {
    console.error('[Admin Subscriptions] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const getSubscriptionDetails = async (req, res) => {
  try {
    const { subscriptionId } = req.params;
    const subscription = await UserSubscription.findById(subscriptionId)
      .populate('userId', 'name email plan role')
      .populate('activatedBy', 'name email')
      .lean();
    if (!subscription) return res.status(404).json({ message: 'Subscription not found' });

    res.json({ subscription });
  } catch (error) {
    console.error('[Admin Subscription Details] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const updateSubscription = async (req, res) => {
  try {
    const { subscriptionId } = req.params;
    const { planId, status, expiryDate, monthlyAmount } = req.body;

    const subscription = await UserSubscription.findById(subscriptionId);
    if (!subscription) return res.status(404).json({ message: 'Subscription not found' });

    const previousStatus = subscription.status;
    const previousPlan = subscription.planId;

    if (planId) subscription.planId = planId;
    if (status) subscription.status = status;
    if (expiryDate) subscription.expiryDate = new Date(expiryDate);
    if (monthlyAmount !== undefined) subscription.monthlyAmount = monthlyAmount;

    const plan = getPlanDefinition(subscription.planId);
    if (plan) {
      subscription.planName = plan.name;
    }

    await subscription.save();

    const user = await User.findById(subscription.userId);
    if (user && status === 'active') {
      user.plan = subscription.planId;
      await user.save();
    }

    await logAdminAction(req.user.id, 'update_subscription', 'UserSubscription', subscription._id, {
      previousStatus,
      previousPlan,
      newStatus: subscription.status,
      newPlan: subscription.planId,
      expiryDate: subscription.expiryDate,
    }, true);

    res.json({ message: 'Subscription updated', subscription });
  } catch (error) {
    console.error('[Admin Update Subscription] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const activateSubscription = async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ message: 'User ID is required' });

    const subscription = await UserSubscription.findOne({ userId });
    if (!subscription) return res.status(404).json({ message: 'No subscription found for this user' });
    if (subscription.status !== 'pending') {
      return res.status(400).json({ message: 'Subscription is not in pending state' });
    }

    const plan = getPlanDefinition(subscription.planId);
    const activationDate = new Date();

    subscription.status = 'active';
    subscription.activatedBy = req.user.id;
    subscription.activatedAt = activationDate;
    subscription.startDate = activationDate;
    subscription.expiryDate = ADD_MONTHS(activationDate);
    await subscription.save();

    const user = await User.findById(userId);
    if (user) {
      user.plan = subscription.planId;
      await user.save();
    }

    await logAdminAction(req.user.id, 'activate_subscription', 'UserSubscription', subscription._id, {
      targetUserId: userId,
      planId: subscription.planId,
      planName: subscription.planName,
      expiryDate: subscription.expiryDate,
    }, true);

    res.json({
      message: `Subscription activated for ${subscription.planName}.`,
      userId,
      planId: subscription.planId,
      planName: subscription.planName,
      status: 'active',
      startDate: subscription.startDate,
      expiryDate: subscription.expiryDate,
    });
  } catch (error) {
    console.error('[Admin Activate Subscription] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const getAllPlans = async (req, res) => {
  try {
    const plans = await SubscriptionPlan.find({}).sort({ priceMonthly: 1 }).lean();
    res.json({ plans });
  } catch (error) {
    console.error('[Admin Plans] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const updatePlan = async (req, res) => {
  try {
    const { planId } = req.params;
    const updates = req.body;

    const plan = await SubscriptionPlan.findOne({ planId });
    if (!plan) return res.status(404).json({ message: 'Plan not found' });

    const previousValues = { ...plan.toObject() };

    if (updates.name) plan.name = updates.name;
    if (updates.description) plan.description = updates.description;
    if (updates.priceMonthly !== undefined) plan.priceMonthly = Number(updates.priceMonthly);
    if (updates.isPaid !== undefined) plan.isPaid = updates.isPaid;
    if (updates.popular !== undefined) plan.popular = updates.popular;
    if (updates.isActive !== undefined) plan.isActive = updates.isActive;
    if (updates.features) plan.features = updates.features;
    if (updates.limits) plan.limits = updates.limits;

    await plan.save();

    await logAdminAction(req.user.id, 'update_plan', 'SubscriptionPlan', plan._id, {
      planId,
      previousValues,
      newValues: plan.toObject(),
    }, true);

    res.json({ message: 'Plan updated', plan });
  } catch (error) {
    console.error('[Admin Update Plan] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const getSubscriptionStats = async (req, res) => {
  try {
    const safeCount = async (filter = {}) => {
      try {
        return await UserSubscription.countDocuments(filter);
      } catch (e) {
        return 0;
      }
    };

    const [
      totalSubscriptions,
      activeSubscriptions,
      pendingSubscriptions,
      cancelledSubscriptions,
      pastDueSubscriptions,
    ] = await Promise.all([
      safeCount({}),
      safeCount({ status: 'active' }),
      safeCount({ status: 'pending' }),
      safeCount({ status: 'cancelled' }),
      safeCount({ status: 'past_due' }),
    ]);

    let revenueByPlan = [];
    let planDistribution = [];

    try {
      revenueByPlan = await UserSubscription.aggregate([
        { $match: { status: 'active', isPaid: true } },
        { $group: { _id: '$planId', total: { $sum: '$monthlyAmount' }, count: { $sum: 1 } } },
      ]);
    } catch (e) {
      console.error('[Subscription Stats] revenueByPlan aggregate failed:', e.message);
    }

    try {
      planDistribution = await User.aggregate([
        { $group: { _id: '$plan', count: { $sum: 1 } } },
      ]);
    } catch (e) {
      console.error('[Subscription Stats] planDistribution aggregate failed:', e.message);
    }

    res.json({
      totalSubscriptions,
      activeSubscriptions,
      pendingSubscriptions,
      cancelledSubscriptions,
      pastDueSubscriptions,
      revenueByPlan,
      planDistribution,
    });
  } catch (error) {
    console.error('[Admin Subscription Stats] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};
