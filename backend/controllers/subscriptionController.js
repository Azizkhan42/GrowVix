import UserSubscription from '../models/UserSubscription.js';
import User from '../models/User.js';
import MonthlyUsage from '../models/MonthlyUsage.js';
import {
  getPlanDefinition,
  ALL_PLANS,
  isPaidPlan,
} from '../config/planDefinitions.js';
import {
  getUserSubscriptionInfo,
  getCurrentUsage,
} from '../middleware/subscriptionMiddleware.js';

const ADD_MONTHS = (date) => {
  const d = new Date(date);
  d.setMonth(d.getMonth() + 1);
  return d;
};

/**
 * GET /api/subscription/plans
 * Public: list all available subscription plans (server-side source of truth).
 */
export const getPlans = async (req, res) => {
  try {
    const plans = ALL_PLANS.map((p) => ({
      id: p.id,
      name: p.name,
      priceMonthly: p.priceMonthly,
      currency: p.currency,
      billingCycle: p.billingCycle,
      description: p.description,
      popular: p.popular,
      isPaid: p.isPaid,
      features: p.features,
      limits: p.limits,
    }));
    res.json({ plans });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * GET /api/subscription/me
 * Protected: current user's subscription and usage overview.
 */
export const getMySubscription = async (req, res) => {
  try {
    const userId = req.user.id;
    const { planId, planName, plan, status, isPaid, subscription } =
      await getUserSubscriptionInfo(userId);
    const usage = await getCurrentUsage(userId);

    const limits = plan.limits;

    res.json({
      planId,
      planName,
      priceMonthly: plan.priceMonthly,
      currency: plan.currency,
      status,
      isPaid,
      startDate: subscription ? subscription.startDate : null,
      expiryDate: subscription ? subscription.expiryDate : null,
      monthlyAmount: subscription ? subscription.monthlyAmount : plan.priceMonthly,
      usage: {
        aiContentGenerations: { used: usage.aiContentGenerations, limit: limits.aiContentGenerations },
        aiImageGenerations: { used: usage.aiImageGenerations, limit: limits.aiImageGenerations },
        competitorAnalyses: { used: usage.competitorAnalysesLive, limit: limits.competitorAnalyses },
        scheduledPosts: { used: usage.scheduledPosts, limit: limits.scheduledPosts },
        businessProfiles: { used: usage.businessProfiles, limit: limits.businessProfiles },
        connectedSocialAccounts: { used: usage.connectedSocialAccounts, limit: limits.connectedSocialAccounts },
      },
      features: plan.features,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * POST /api/subscription/request
 * Protected: request a plan change.
 * - Switching to Free is immediate.
 * - Switching to a paid plan creates a pending subscription awaiting admin activation.
 */
export const requestPlanChange = async (req, res) => {
  try {
    const userId = req.user.id;
    const { planId } = req.body;

    if (!planId || !['free', 'pro', 'agency'].includes(planId)) {
      return res.status(400).json({ message: 'Invalid subscription plan' });
    }

    const plan = getPlanDefinition(planId);
    const current = await getUserSubscriptionInfo(userId);

    if (current.planId === planId) {
      return res.status(400).json({ message: 'You are already on this plan' });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (isPaidPlan(planId)) {
      // Paid upgrades require manual admin activation (no payment gateway yet).
      let subscription = await UserSubscription.findOne({ userId });
      if (!subscription) {
        subscription = new UserSubscription({
          userId,
          planId,
          planName: plan.name,
          status: 'pending',
          monthlyAmount: plan.priceMonthly,
          currency: plan.currency,
          isPaid: true,
          activationRequestedAt: new Date(),
        });
      } else {
        subscription.planId = planId;
        subscription.planName = plan.name;
        subscription.status = 'pending';
        subscription.monthlyAmount = plan.priceMonthly;
        subscription.currency = plan.currency;
        subscription.isPaid = true;
        subscription.activationRequestedAt = new Date();
        subscription.activatedBy = undefined;
        subscription.activatedAt = undefined;
      }
      await subscription.save();

      return res.status(200).json({
        message: `Upgrade request to ${plan.name} submitted. Awaiting admin activation.`,
        planId,
        planName: plan.name,
        status: 'pending',
        priceMonthly: plan.priceMonthly,
        currency: plan.currency,
      });
    }

    // Free plan: immediate switch.
    user.plan = 'free';
    await user.save();

    let subscription = await UserSubscription.findOne({ userId });
    if (!subscription) {
      subscription = new UserSubscription({
        userId,
        planId: 'free',
        planName: 'Free',
        status: 'active',
        monthlyAmount: 0,
        currency: 'PKR',
        isPaid: false,
        startDate: new Date(),
        expiryDate: null,
      });
    } else {
      subscription.planId = 'free';
      subscription.planName = 'Free';
      subscription.status = 'active';
      subscription.monthlyAmount = 0;
      subscription.currency = 'PKR';
      subscription.isPaid = false;
      subscription.startDate = new Date();
      subscription.expiryDate = null;
      subscription.activatedBy = undefined;
      subscription.activatedAt = undefined;
      subscription.cancelledAt = undefined;
    }
    await subscription.save();

    return res.json({
      message: 'Switched to Free plan.',
      planId: 'free',
      planName: 'Free',
      status: 'active',
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * POST /api/subscription/cancel
 * Protected: cancel subscription and revert to Free.
 */
export const cancelSubscription = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.plan = 'free';
    await user.save();

    const subscription = await UserSubscription.findOne({ userId });
    if (subscription) {
      subscription.planId = 'free';
      subscription.planName = 'Free';
      subscription.status = 'cancelled';
      subscription.isPaid = false;
      subscription.monthlyAmount = 0;
      subscription.cancelledAt = new Date();
      subscription.expiryDate = new Date();
      await subscription.save();
    }

    return res.json({
      message: 'Subscription cancelled. You are now on the Free plan.',
      planId: 'free',
      planName: 'Free',
      status: 'cancelled',
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * PATCH /api/subscription/admin/activate
 * Protected (admin only): manually activate a pending paid subscription.
 */
export const adminActivateSubscription = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const { userId } = req.body;
    if (!userId) {
      return res.status(400).json({ message: 'User ID is required' });
    }

    const subscription = await UserSubscription.findOne({ userId });
    if (!subscription) {
      return res.status(404).json({ message: 'No subscription found for this user' });
    }
    if (subscription.status !== 'pending') {
      return res.status(400).json({ message: 'Subscription is not in pending state' });
    }

    const plan = getPlanDefinition(subscription.planId);
    const now = new Date();

    subscription.status = 'active';
    subscription.activatedBy = req.user.id;
    subscription.activatedAt = now;
    subscription.startDate = now;
    subscription.expiryDate = ADD_MONTHS(now);
    await subscription.save();

    const user = await User.findById(userId);
    if (user) {
      user.plan = subscription.planId;
      await user.save();
    }

    return res.json({
      message: `Subscription activated for ${subscription.planName}.`,
      userId,
      planId: subscription.planId,
      planName: subscription.planName,
      status: 'active',
      startDate: subscription.startDate,
      expiryDate: subscription.expiryDate,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * POST /api/subscription/admin/reset-usage
 * Protected (admin only): reset monthly usage counters for a user.
 */
export const adminResetUsage = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const { userId } = req.body;
    if (!userId) {
      return res.status(400).json({ message: 'User ID is required' });
    }

    const now = new Date();
    await MonthlyUsage.findOneAndUpdate(
      { userId, year: now.getFullYear(), month: now.getMonth() + 1 },
      {
        aiContentGenerations: 0,
        aiImageGenerations: 0,
        competitorAnalyses: 0,
        scheduledPosts: 0,
      },
      { upsert: true }
    );

    return res.json({ message: 'Usage counters reset.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
